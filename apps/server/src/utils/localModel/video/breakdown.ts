import { execFile } from "node:child_process";
import { availableParallelism, tmpdir } from "node:os";
import { join, relative } from "node:path";
import { promisify } from "node:util";
import { constants, copyFile, lstat, mkdtemp, readdir, rename, rm, writeFile } from "@toonflow/file";
import { findJumps } from "@toonflow/node-video/motionCheck";
import { createSceneDetector } from "@toonflow/node-video/sceneDetector";
import type { BreakdownOptions } from "@/routes/localModels/breakdownVideo";
import { prepareWorkspaceFfmpeg } from "@/utils/ffmpeg";
import { mediaOptions, probeSource, readFrames, startFfmpeg } from "@/utils/localModel/video/processing";
import { lockWorkspaceFiles, resolveWorkspacePath } from "@/utils/workspace/files";

type Media = Awaited<ReturnType<typeof probeSource>>;
type Job = { ffmpeg: string; ffprobe: string; source: string; media: Media; rate: number; temporary: string; signal: AbortSignal; progress: (percent: number) => void };
const outputPath = /^assets\/[\w-]{1,64}(?:\/[\w-]{1,64}){0,2}\/(?:sceneManifest\.json|strips\.json|result\.mp4)$/;
const maximumShots = 1000;

/** 同时最多运行 limit 个任务，任一失败即停止领取新任务。 */
async function runPool<T>(items: T[], limit: number, run: (item: T, index: number) => Promise<void>) {
  let next = 0, failed = false;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (!failed && next < items.length) {
      const index = next++;
      try { await run(items[index]!, index); } catch (error) { failed = true; throw error; }
    }
  }));
}

/** 所有步骤共用同一条按固定帧率展开的时间轴：第 n 帧就是 n / rate 秒，检测、取帧与切割不会互相错位。 */
function timeline({ rate }: Job) {
  return `setpts=PTS-STARTPTS,fps=${rate}`;
}

async function runCommand({ ffmpeg, signal }: Job, args: string[], onFrame?: (frame: number) => void) {
  const { child, finished } = startFfmpeg(ffmpeg, onFrame ? ["-progress", "pipe:1", ...args] : args, signal);
  child.stdin.end();
  child.stdout.setEncoding("utf8").on("data", (text: string) => {
    const frame = text.match(/frame=\s*(\d+)/g)?.at(-1)?.match(/\d+/)?.[0];
    if (frame) onFrame?.(Number(frame));
  });
  await finished;
}

/** 一遍解码找出所有切点，同时记下每帧的变化量，用来挑选稳定清晰的关键帧。step 大于 0 时顺带存下每隔 step 帧的原图，短片不必再解码第二遍。 */
async function detectShots(job: Job, options: Extract<BreakdownOptions, { operation: "breakdown" }>, step: number, audioOutput: string[]) {
  const { ffmpeg, source, media, rate, signal } = job;
  const scale = Math.min(1, 256 / Math.max(media.width, media.height));
  const width = Math.max(2, Math.round(media.width * scale)), height = Math.max(2, Math.round(media.height * scale)), pixels = width * height;
  const { method } = options, jumping = method === "beat" || method === "auto";
  const detector = createSceneDetector({ method: method === "content" ? "content" : "adaptive", threshold: jumping ? 3 : options.threshold, minSceneSeconds: method === "auto" ? 0.6 : options.minSceneSeconds });
  const cuts: number[] = [], change: number[] = [];
  let previous: Buffer | undefined, frames = 0;
  const small = `scale=${width}:${height}:flags=fast_bilinear`;
  const { child, finished } = startFfmpeg(ffmpeg, [...mediaOptions, "-i", source, "-filter_complex", step
    ? `[0:${media.index}]${timeline(job)},split[a][b];[a]${small}[small];[b]select='not(mod(n\\,${step}))'[full]` : `[0:${media.index}]${timeline(job)},${small}[small]`,
    "-map", "[small]", "-an", "-pix_fmt", "rgb24", "-f", "rawvideo", "pipe:1",
    ...(step ? ["-map", "[full]", "-an", "-fps_mode", "passthrough", "-q:v", "2", "-start_number", "0", join(job.temporary, "frame%06d.jpg")] : []), ...audioOutput], signal);
  child.stdin.end();
  async function collect() {
    for await (const frame of readFrames(child.stdout, pixels * 3)) {
      signal.throwIfAborted();
      cuts.push(...detector.processFrame(frame, frames / rate).map(time => Math.round(time * rate)));
      if (previous) {
        let total = 0;
        for (let i = 0; i < frame.length; i += 3) {
          total += Math.abs(frame[i]! + frame[i + 1]! + frame[i + 2]! - previous[i]! - previous[i + 1]! - previous[i + 2]!);
        }
        change.push(total / pixels / 3);
      }
      previous = frame;
      frames++;
      if (media.estimatedFrames) job.progress(Math.min(55, 55 * frames * media.rate[0]! / media.rate[1]! / rate / media.estimatedFrames));
    }
  }
  await Promise.all([finished, collect()]);
  if (!frames) throw new Error("素材没有可读取的视频画面");
  cuts.push(...detector.finish().map(time => Math.round(time * rate)));
  const jumps = jumping ? findJumps(change).map(index => index + 1) : [];
  // 自动识别：平均不到 1.5 秒就跳一次的按卡点快剪处理，其余按普通镜头切换处理。
  const beat = method === "beat" || (method === "auto" && jumps.length >= 3 && frames / rate / (jumps.length + 1) < 1.5);
  const gap = Math.max(1, Math.round((method === "auto" ? 0.25 : options.minSceneSeconds) * rate));
  let accepted = [...new Set(cuts)].filter(cut => cut > 0 && cut < frames);
  if (beat) {
    // 卡点快剪常在同一布景里跳姿势，整体差异小，按突变识别；换景仍由场景检测补齐。
    const spaced: number[] = [];
    for (const cut of [...jumps, ...accepted]) if (cut >= gap && frames - cut >= gap && spaced.every(other => Math.abs(other - cut) >= gap)) spaced.push(cut);
    accepted = spaced;
  }
  const edges = [0, ...accepted.sort((a, b) => a - b), frames];
  if (edges.length - 1 > maximumShots) throw new Error(`识别出超过 ${maximumShots} 个镜头，请先把视频分段或调高画面变化幅度`);
  return { frames, change, beat, shots: edges.slice(1).map((end, index) => ({ start: edges[index]!, end })) };
}

/** 关键帧取镜头中后段最稳的一帧：避开刚切换时的运动模糊，姿势也已到位。 */
function steadyFrame(change: number[], start: number, end: number, step: number) {
  const length = end - start, first = start + Math.floor(length * 0.3), last = Math.max(first, start + Math.floor((length - 1) * 0.85));
  const middle = (start + end - 1) / 2;
  let best = -1, lowest = Infinity;
  // 只有每隔 step 帧存了原图；中后段没有可用的就放宽到整个镜头。
  const available = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, index) => from + index).filter(frame => frame % step === 0);
  const inside = available(first, last);
  for (const frame of inside.length ? inside : available(start, end - 1)) {
    const motion = Math.max(change[frame - 1] ?? 0, change[frame] ?? 0) + 0.5 * Math.abs(frame - middle) / Math.max(1, length);
    if (motion < lowest) { lowest = motion; best = frame; }
  }
  return best < 0 ? Math.floor(middle) : best;
}

/** 跳到某个时间点平均要多解一百多帧：镜头密集时一遍解码更快，长片镜头稀疏时逐点跳转更快。 */
function prefersSinglePass(count: number, frames: number) {
  return frames / count < 200;
}
const selectFrames = (frames: number[]) => `select='${[...new Set(frames)].sort((a, b) => a - b).map(frame => `eq(n\\,${frame})`).join("+")}'`;

async function breakdown(job: Job, options: Extract<BreakdownOptions, { operation: "breakdown" }>, publish: (files: string[]) => Promise<string>) {
  const { source, media, rate, temporary } = job;
  const { stdout } = await promisify(execFile)(job.ffprobe, ["-v", "error", ...mediaOptions, "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", "-i", source],
    { encoding: "utf8", signal: job.signal, windowsHide: true });
  const audible = !!stdout.trim(), audio = options.audio && audible;
  const audioOutput = audio ? ["-map", "0:a:0", "-c:a", "libmp3lame", "-b:a", "192k", join(temporary, "originalAudio.mp3")] : [];
  // 短片在检测的同时每秒存约 8 张原图，检测完直接挑选；长片会占太多临时空间，检测后再取。
  const expected = media.estimatedFrames * media.rate[1]! / media.rate[0]! * rate, spacing = Math.max(1, Math.round(rate / 8));
  const step = options.frames && expected && expected / spacing * media.width * media.height < 1.2e9 ? spacing : 0;
  const { frames, change, beat, shots } = await detectShots(job, options, step, audioOutput);
  const keyframes = shots.map(shot => steadyFrame(change, shot.start, shot.end, step || 1));
  const name = (index: number, extension: string) => `shot${String(index + 1).padStart(3, "0")}.${extension}`;
  // 极短镜头可能没有存到原图，单独补取。
  const missing = keyframes.flatMap((frame, index) => step && frame % step === 0 ? [] : [index]);
  if (step) for (const [index, frame] of keyframes.entries()) if (!missing.includes(index)) await rename(join(temporary, `frame${String(frame / step).padStart(6, "0")}.jpg`), join(temporary, name(index, "jpg")));
  const input = [...mediaOptions, "-i", source];
  const report = (frame: number) => job.progress(55 + Math.min(40, 40 * frame / frames));
  if (options.clips) {
    const starts = shots.slice(1).map(shot => shot.start);
    await runCommand(job, [...input, "-map", `0:${media.index}`, "-map", "0:a:0?", "-vf", `${timeline(job)},pad=ceil(iw/2)*2:ceil(ih/2)*2`, "-c:v", "libx264", "-preset", "superfast", "-crf", "19", "-pix_fmt", "yuv420p",
      "-c:a", "aac", "-b:a", "192k", ...(starts.length ? ["-force_key_frames", starts.map(frame => (frame / rate).toFixed(6)).join(","), "-f", "segment", "-segment_frames", starts.join(","),
        "-segment_format_options", "movflags=+faststart", "-reset_timestamps", "1", "-segment_start_number", "1", join(temporary, "shot%03d.mp4")] : ["-movflags", "+faststart", join(temporary, "shot001.mp4")])], report);
  }
  if (options.frames && missing.length) {
    if (missing.length === shots.length && prefersSinglePass(shots.length, frames)) {
      await runCommand(job, [...input, "-map", `0:${media.index}`, "-an", "-vf", `${timeline(job)},${selectFrames(keyframes)}`,
        "-fps_mode", "passthrough", "-q:v", "2", "-start_number", "1", join(temporary, "shot%03d.jpg")]);
    } else {
      let done = 0;
      await runPool(missing, 3, async index => {
        await runCommand(job, [...mediaOptions, "-ss", Math.max(0, media.offset + keyframes[index]! / rate - 0.000001).toFixed(6), "-i", source, "-map", `0:${media.index}`, "-an", "-frames:v", "1", "-q:v", "2", join(temporary, name(index, "jpg"))]);
        if (!options.clips) job.progress(55 + 40 * ++done / missing.length);
      });
    }
  }
  const files = (await readdir(temporary)).filter(file => !file.startsWith("frame"));
  for (const [enabled, extension, label] of [[options.frames, "jpg", "关键帧"], [options.clips, "mp4", "视频片段"]] as const) {
    const count = files.filter(file => /^shot\d+\./.test(file) && file.endsWith(`.${extension}`)).length;
    if (enabled && count !== shots.length) throw new Error(`${label}数量与镜头不一致，请重试或关闭「${label}」`);
  }
  const directory = await publish(files);
  const duration = frames / rate;
  return {
    scenes: shots.map(({ start, end }, index) => ({
      index: index + 1, start: start / rate, end: end / rate,
      ...(options.frames ? { image: `${directory}/${name(index, "jpg")}` } : {}), ...(options.clips ? { video: `${directory}/${name(index, "mp4")}` } : {}),
      sampleTimes: [...new Set([0.1, 0.5, 0.9].map(position => start + Math.round((end - start - 1) * position)))].map(frame => frame / rate),
    })),
    ...(audio ? { audio: `${directory}/originalAudio.mp3` } : {}),
    ...(options.audio && !audible ? { warning: "视频没有音轨，已跳过原音轨提取" } : {}),
    beat, duration, width: media.width, height: media.height, sourceVideoOffset: media.offset, sourceVideoStreamIndex: media.index,
  };
}

/** 把每个镜头前、中、后三张画面横向拼成一张小图，AI 一次能看多个镜头。 */
async function strips(job: Job, options: Extract<BreakdownOptions, { operation: "strips" }>, publish: (files: string[]) => Promise<string>) {
  const { ffmpeg, source, media, rate, temporary, signal } = job;
  const scale = Math.min(1, 384 / Math.max(media.width, media.height));
  const width = Math.max(2, Math.round(media.width * scale)), height = Math.max(2, Math.round(media.height * scale)), size = width * height * 3;
  const wanted = options.shots.map(shot => shot.times.map(time => Math.round(time * rate)));
  const frames = [...new Set(wanted.flat())].sort((a, b) => a - b), pictures = new Map<number, Buffer>();
  const last = frames.at(-1)! + 1;
  if (prefersSinglePass(frames.length, last)) {
    const { child, finished } = startFfmpeg(ffmpeg, [...mediaOptions, "-i", source, "-map", `0:${media.index}`, "-an", "-vf", `${timeline(job)},${selectFrames(frames)},scale=${width}:${height}`,
      "-fps_mode", "passthrough", "-frames:v", String(frames.length), "-pix_fmt", "rgb24", "-f", "rawvideo", "pipe:1"], signal);
    child.stdin.end();
    async function collect() {
      let index = 0;
      for await (const frame of readFrames(child.stdout, size)) { pictures.set(frames[index++]!, frame); job.progress(90 * index / frames.length); }
    }
    await Promise.all([finished, collect()]);
  } else {
    await runPool(frames, 3, async frame => {
      const { stdout } = await promisify(execFile)(ffmpeg, ["-v", "error", "-nostdin", ...mediaOptions, "-ss", Math.max(0, media.offset + frame / rate - 0.000001).toFixed(6), "-i", source,
        "-map", `0:${media.index}`, "-frames:v", "1", "-an", "-vf", `scale=${width}:${height}`, "-pix_fmt", "rgb24", "-f", "rawvideo", "pipe:1"],
        { encoding: "buffer", maxBuffer: size + 65536, signal, windowsHide: true, killSignal: "SIGKILL" });
      if (stdout.length === size) pictures.set(frame, stdout);
      job.progress(90 * pictures.size / frames.length);
    });
  }
  const { PhotonImage } = await import("@silvia-odwyer/photon-node");
  const files: string[] = [];
  for (const [index, list] of wanted.entries()) {
    signal.throwIfAborted();
    const found = list.map(frame => pictures.get(frame)).filter(picture => !!picture);
    if (!found.length) throw new Error(`第 ${options.shots[index]!.index} 个镜头的参考画面读取失败`);
    const gap = 6, stride = width * found.length + gap * (found.length - 1), rgba = new Uint8Array(stride * height * 4).fill(255);
    for (const [column, picture] of found.entries()) for (let y = 0; y < height; y++) {
      let to = (y * stride + column * (width + gap)) * 4;
      for (let from = y * width * 3, end = from + width * 3; from < end; from += 3, to += 4) {
        rgba[to] = picture[from]!; rgba[to + 1] = picture[from + 1]!; rgba[to + 2] = picture[from + 2]!;
      }
    }
    const image = new PhotonImage(rgba, stride, height), file = `strip${String(options.shots[index]!.index).padStart(3, "0")}.jpg`;
    try { await writeFile(join(temporary, file), image.get_bytes_jpeg(82)); } finally { image.free(); }
    files.push(file);
  }
  const directory = await publish(files);
  return { strips: options.shots.map((shot, index) => ({ index: shot.index, path: `${directory}/${files[index]}`, count: wanted[index]!.length })) };
}

/** 按原片每个镜头的起止时间铺上新素材并配回原声；没有素材的镜头沿用前一个画面，节奏始终与原片一致。 */
async function compose(job: Job, root: string, options: Extract<BreakdownOptions, { operation: "compose" }>) {
  const { source, media, temporary, signal } = job;
  const rate = 30, ratio = Math.min(1, 1080 / Math.min(media.width, media.height));
  const width = Math.round(media.width * ratio / 2) * 2, height = Math.round(media.height * ratio / 2) * 2;
  const paths = await Promise.all(options.shots.map(async shot => (await resolveWorkspacePath(root, shot.path)).path));
  const encoding = ["-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", "-r", String(rate), "-video_track_timescale", "15360"];
  const release = lockWorkspaceFiles(paths);
  let done = 0;
  try {
    await runPool(options.shots, Math.max(1, Math.min(4, Math.floor(availableParallelism() / 2))), async (shot, index) => {
      signal.throwIfAborted();
      const count = Math.max(1, Math.round(shot.end * rate) - Math.round(shot.start * rate));
      const target = join(temporary, `part${String(index).padStart(4, "0")}.mp4`);
      if (shot.kind === "image") {
        // 短镜头落点轻微回弹；长镜头缓慢推近，先放大再缩放，避免逐像素取整造成的抖动。
        const quick = count < rate * 1.2, zoom = quick ? "1+0.06*exp(-on/3)" : `1+0.05*on/${count}`, w = quick ? width : width * 2, h = quick ? height : height * 2;
        await runCommand(job, ["-i", paths[index]!, "-an", "-vf", `scale=${w}:${h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${w}:${h},`
          + `zoompan=z='${zoom}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${count}:s=${width}x${height}:fps=${rate},setsar=1`, "-frames:v", String(count), ...encoding, target]);
      } else {
        await runCommand(job, [...mediaOptions, "-i", paths[index]!, "-an", "-vf", `setpts=PTS-STARTPTS,fps=${rate},scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},setsar=1,`
          + `tpad=stop_mode=clone:stop_duration=${(count / rate + 1).toFixed(3)}`, "-frames:v", String(count), ...encoding, target]);
      }
      job.progress(90 * ++done / options.shots.length);
    });
  } finally { release(); }
  const list = join(temporary, "parts.txt"), output = join(temporary, "result.mp4");
  await writeFile(list, options.shots.map((_, index) => `file 'part${String(index).padStart(4, "0")}.mp4'\n`).join(""));
  const total = (Math.round(options.shots.at(-1)!.end * rate) - Math.round(options.shots[0]!.start * rate)) / rate;
  await runCommand(job, ["-f", "concat", "-safe", "0", "-i", list, ...(options.sound ? [...mediaOptions, "-ss", (media.offset + options.shots[0]!.start).toFixed(6), "-i", source] : []),
    "-map", "0:v:0", ...(options.sound ? ["-map", "1:a:0?", "-c:a", "aac", "-b:a", "192k"] : []), "-c:v", "copy", "-t", total.toFixed(6), "-movflags", "+faststart", output]);
  return output;
}

/** 逐帧拉片与拉帧复刻的本地处理，只用 FFmpeg，不加载模型。结果写入调用方已创建的独立目录。 */
export async function breakdownWorkspaceVideo(root: string, source: string, output: string, options: BreakdownOptions,
  onProgress: (completed: number, total: number) => void, signal: AbortSignal) {
  signal.throwIfAborted();
  const fileName = { breakdown: "sceneManifest.json", strips: "strips.json", compose: "result.mp4" }[options.operation];
  if (!outputPath.test(output) || !output.endsWith(`/${fileName}`)) throw Object.assign(new Error("文件路径无效"), { status: 400 });
  const directory = output.slice(0, output.lastIndexOf("/"));
  const stop = new AbortController(), lifetime = AbortSignal.any([signal, stop.signal]);
  const [input, target] = await Promise.all([resolveWorkspacePath(root, source), resolveWorkspacePath(root, output)]);
  if (relative(join(root, output), target.path)) throw Object.assign(new Error("不能通过符号链接操作文件"), { status: 403 });
  const release = lockWorkspaceFiles([input.path, target.path]);
  let temporary: string | undefined;
  try {
    if (!(await lstat(input.path)).isFile()) throw Object.assign(new Error("来源必须是当前工作区内的普通文件"), { status: 400 });
    const tools = await prepareWorkspaceFfmpeg(lifetime);
    const media = await probeSource(tools.ffprobe, input.path, lifetime);
    temporary = await mkdtemp(join(tmpdir(), "toonflowBreakdown"));
    const job: Job = { ffmpeg: tools.ffmpeg, ffprobe: tools.ffprobe, source: input.path, media, rate: Math.min(60, media.rate[0]! / media.rate[1]!), temporary, signal: lifetime, progress: percent => onProgress(percent, 100) };
    const publish = async (files: string[]) => {
      lifetime.throwIfAborted();
      const folder = await resolveWorkspacePath(root, directory);
      if (relative(join(root, directory), folder.path)) throw Object.assign(new Error("不能通过符号链接操作文件"), { status: 403 });
      for (const file of files) await copyFile(join(temporary!, file), join(folder.path, file), constants.COPYFILE_EXCL);
      return directory;
    };
    if (options.operation === "compose") {
      const staged = await compose(job, root, options);
      lifetime.throwIfAborted();
      await copyFile(staged, target.path, constants.COPYFILE_EXCL);
      return;
    }
    const result = options.operation === "breakdown" ? await breakdown(job, options, publish) : await strips(job, options, publish);
    await writeFile(target.path, JSON.stringify({ version: 1, source, ...result, ...(options.operation === "breakdown" ? { manifest: output,
      detection: { algorithm: "rgbHistogramJumpV2", method: options.method, threshold: options.threshold, minSceneSeconds: options.minSceneSeconds, timeOrigin: "firstVideoFrame" } } : {}) }, null, 2), { flag: "wx" });
  } finally {
    stop.abort();
    release();
    if (temporary) await rm(temporary, { recursive: true, force: true }).catch(error => console.warn("FFmpeg 临时目录清理失败", error));
  }
}
