export type MotionIssueCode = "denseCuts" | "cuts" | "noMotion" | "weakMotion" | "tooLong" | "long" | "tooShort"
  | "stutter" | "still" | "blackBackground" | "lostSubject" | "debris";
export interface MotionIssue {
  code: MotionIssueCode;
  level: "warn" | "fail";
  /** 与问题对应的数值：间隔秒数、每秒画面数等，由界面拼进文案。 */
  value?: number;
  /** 问题出现的时间点（秒），最多 5 个。 */
  at?: number[];
}
export interface MotionReport {
  /** depth：灰度深度；line：线稿；footage：普通彩色素材。 */
  kind: "depth" | "line" | "footage";
  level: "pass" | "warn" | "fail";
  seconds: number;
  /** 镜头切换或姿势跳变的时间点。 */
  cuts: number[];
  /** 适合单独动捕和生成的片段：没有跳变，3–8 秒。 */
  segments: { start: number; end: number }[];
  issues: MotionIssue[];
}

const minimumClip = 3, maximumClip = 8;
const round = (value: number, digits = 1) => Number(value.toFixed(digits));

/** 体检使用的小画幅：长边 192，足够看出跳变、停顿与残留，几十秒素材约一秒读完。 */
export function motionCheckSize(width: number, height: number) {
  const scale = Math.min(1, 192 / Math.max(width, height));
  return { width: Math.max(2, Math.round(width * scale)), height: Math.max(2, Math.round(height * scale)) };
}

/**
 * 找出画面突然跳变的位置（镜头切换、卡点跳剪），返回变化序列的下标。
 * 跳变是突然发生的：远大于之前几帧；之后允许缓缓停下，卡点视频常见“跳到位再减速”。
 * 只比较真正变化的画面：低帧率素材会重复帧，直接比较会把每次更新都当成跳变。
 */
export function findJumps(motion: ArrayLike<number>, change: ArrayLike<number> = motion) {
  const recent: number[] = [], jumps: number[] = [];
  for (let index = 0; index < motion.length; index++) {
    if (change[index]! < 0.3) continue;
    const value = motion[index]!;
    if (recent.length && value > 12 && value > 2.5 * Math.max(...recent)) jumps.push(index);
    recent.push(value);
    if (recent.length > 3) recent.shift();
  }
  return jumps;
}

/** 统计黑底引导里脱离主体的小碎片（箭头、道具残角）占主体的比例。 */
function strayShare(gray: Uint8Array, width: number, height: number, visited: Uint8Array, queue: Int32Array) {
  visited.fill(0);
  let largest = 0, stray = 0;
  const areas: number[] = [];
  for (let start = 0; start < gray.length; start++) {
    if (visited[start] || gray[start]! < 24) continue;
    let head = 0, tail = 0;
    queue[tail++] = start;
    visited[start] = 1;
    while (head < tail) {
      const i = queue[head++]!, x = i % width;
      for (const next of [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, i - width, i + width]) {
        if (next < 0 || next >= gray.length || visited[next] || gray[next]! < 24) continue;
        visited[next] = 1;
        queue[tail++] = next;
      }
    }
    areas.push(tail);
    largest = Math.max(largest, tail);
  }
  // 面积达到主体 15% 的视为另一个人，不算残留；几个像素的噪点忽略。
  for (const area of areas) if (area >= 6 && area < largest * 0.15) stray += area;
  return largest ? stray / largest : 0;
}

/**
 * 逐帧体检动作参考。用于两处：动捕前检查原片，避免跑完才发现素材不合适；生成前检查引导视频，避免白花生成费用。
 * 输入为 motionCheckSize 尺寸的 RGB 帧，只做统计，不依赖模型。
 */
export function createMotionCheck(width: number, height: number, fps: number) {
  const area = width * height;
  let previous: Uint8Array | undefined;
  let saturation = 0, dark = 0, covered = 0, solid = 0;
  const change: number[] = [], motion: number[] = [], coverage: number[] = [], strays: number[] = [];
  const visited = new Uint8Array(area), queue = new Int32Array(area);

  function push(frame: Uint8Array) {
    if (frame.length !== area * 3) throw new Error("动作检查需要完整的视频帧");
    const gray = new Uint8Array(area);
    let visible = 0;
    for (let i = 0, j = 0; i < area; i++, j += 3) {
      const r = frame[j]!, g = frame[j + 1]!, b = frame[j + 2]!;
      saturation += Math.max(r, g, b) - Math.min(r, g, b);
      gray[i] = Math.round((r + g + b) / 3);
      if (gray[i]! < 10) dark++; else visible++;
    }
    coverage.push(visible / area);
    covered += visible;
    // 线稿的亮部只有一两个像素宽，四邻都亮的像素很少；深度图则成片相连。
    for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      if (gray[i]! >= 10 && gray[i - 1]! >= 10 && gray[i + 1]! >= 10 && gray[i - width]! >= 10 && gray[i + width]! >= 10) solid++;
    }
    strays.push(strayShare(gray, width, height, visited, queue));
    if (previous) {
      let total = 0, inside = 0, active = 0;
      for (let i = 0; i < area; i++) {
        const now = gray[i]!, before = previous[i]!, delta = Math.abs(now - before);
        total += delta;
        if (now > 10 || before > 10) { inside += delta; active++; }
      }
      change.push(total / area);
      // 黑底引导只有人物在动，按亮部面积计算，避免被大片黑底稀释。
      motion.push(inside / Math.max(active, area * 0.01));
    }
    previous = gray;
  }

  function finish(): MotionReport {
    const frames = coverage.length;
    if (!frames) throw new Error("没有可检查的视频帧");
    const seconds = frames / fps, issues: MotionIssue[] = [];
    const add = (code: MotionIssueCode, level: "warn" | "fail", value?: number, at?: number[]) =>
      issues.push({ code, level, ...(value === undefined ? {} : { value: round(value) }), ...(at ? { at: at.slice(0, 5).map(time => round(time)) } : {}) });

    const live = change.flatMap((value, index) => value >= 0.3 ? [index] : []);
    const cuts = findJumps(motion, change).map(index => (index + 1) / fps);

    // 停顿：连续 0.75 秒以上几乎不变。
    const stills: { start: number; end: number }[] = [];
    let run = 0;
    for (let i = 0; i <= change.length; i++) {
      if (i < change.length && change[i]! < 0.05) { run++; continue; }
      if (run >= fps * 0.75) stills.push({ start: (i - run) / fps, end: i / fps });
      run = 0;
    }
    const stillSeconds = stills.reduce((total, item) => total + item.end - item.start, 0);
    const moving = Math.max(1 / fps, seconds - stillSeconds);

    const guide = saturation / (frames * area) < 1;
    const line = guide && covered > 0 && solid / covered < 0.4;
    const interval = seconds / (cuts.length + 1);
    if (cuts.length >= 3 && interval < 2.5) add("denseCuts", "fail", interval, cuts);
    else if (cuts.length) add("cuts", "warn", cuts.length, cuts);
    const sorted = [...motion].sort((a, b) => a - b), strongest = sorted[Math.floor((sorted.length - 1) * 0.9)] ?? 0;
    if (strongest < 0.3) add("noMotion", "fail");
    else if (strongest < 1) add("weakMotion", "warn");
    if (seconds > 30.5) add("tooLong", "fail", seconds);
    else if (seconds > 10.5) add("long", "warn", seconds);
    else if (seconds < 2.9) add("tooShort", "warn", seconds);
    const rate = live.length / moving;
    if (strongest >= 0.3 && fps >= 20 && rate < 16) add("stutter", "warn", rate);
    if (strongest >= 0.3 && stills.length) add("still", "warn", stillSeconds, stills.map(item => item.start));
    if (guide && !line) {
      const share = dark / (frames * area);
      if (share >= 0.5) {
        add("blackBackground", "warn", share * 100);
        const typical = [...coverage].sort((a, b) => a - b)[Math.floor(frames / 2)]!;
        const lost: number[] = [];
        for (let i = 0, count = 0; i < frames; i++) {
          count = coverage[i]! < Math.min(0.01, typical * 0.25) ? count + 1 : 0;
          if (count === 3) lost.push((i - 2) / fps);
        }
        if (typical >= 0.02 && lost.length) add("lostSubject", "warn", undefined, lost);
        const dirty = strays.flatMap((value, index) => value > 0.01 ? [index / fps] : []);
        if (dirty.length > frames * 0.05) add("debris", "warn", 100 * dirty.length / frames, dirty.filter((time, index) => !index || time - dirty[index - 1]! > 0.3));
      }
    }

    // 按跳变切开，再把过长的镜头均分到 8 秒以内；不足 3 秒的碎片不能单独使用。
    const tail = stills.at(-1), end = tail && seconds - tail.end < 0.1 ? tail.start : seconds;
    const edges = [0, ...cuts.filter(time => time < end), end];
    const segments = edges.slice(1).flatMap((stop, index) => {
      const start = edges[index]!, length = stop - start;
      if (length < minimumClip) return [];
      const parts = Math.ceil(length / maximumClip - 0.01);
      return Array.from({ length: parts }, (_, part) => ({ start: round(start + length * part / parts, 3), end: round(start + length * (part + 1) / parts, 3) }));
    });
    return {
      kind: line ? "line" : guide ? "depth" : "footage",
      level: issues.some(item => item.level === "fail") ? "fail" : issues.length ? "warn" : "pass",
      seconds: round(seconds), cuts: cuts.map(time => round(time, 2)), segments, issues,
    };
  }

  return { push, finish };
}
