import { computed, nextTick, ref } from "vue";
import { useNode, useVueFlow, type Edge, type Node } from "@vue-flow/core";
import { useNodeToolsContext, type NodeMediaModel, type NodeMediaValue, type WorkspaceFiles } from "@toonflow/nodes-scaffold/runtime";
import { runMediaModelJob } from "@toonflow/node-shared/mediaModelJob";
import { closestRatio, fittingDuration, fittingResolution } from "@toonflow/node-shared/modelFit";
import type { AnalysisResult, AnalysisScene } from "./videoAnalysis";
import type { ScriptShot } from "./script";

export const remakeSlots = ["person", "product", "scene"] as const;
export type RemakeSlot = typeof remakeSlots[number];
export type RemakeStage = "image" | "video";
/** script 存在时为“套结构”：画面按新脚本写，不再参考原片关键帧。 */
export type RemakePlan = { replace: RemakeSlot[]; shots: { index: number; video: boolean }[]; script?: ScriptShot[] };
/** 可以分几次搭：每套穿搭或产品选自己的镜头，slots 是这个镜头用到的“我的…”图片节点。 */
export type RemakeState = { shots: { index: number; start: number; end: number; image: string; video?: string; slots: string[] }[] };
/** “省钱”做法里短于这个时长的镜头只出图：一拍一个姿势，用图片回弹代替视频生成。 */
export const stillSeconds = 1.2;

const outputKeys = { image: "image", video: "video" } as const;
const slotLabels: Record<RemakeSlot, string> = { person: "我的人物", product: "我的产品", scene: "我的场景" };
const referenceKey = (source: string, sourceHandle: string) => encodeURIComponent(JSON.stringify([source, sourceHandle]));
const known = (value?: string) => value && !/无法确认/.test(value) ? value.trim() : "";

/** 出图提示词：原片关键帧只当构图参考，长相、服装、品牌和文字一律不沿用。写给模型看，固定中文。 */
export function imagePrompt(scene: AnalysisScene, replace: RemakeSlot[]) {
  const number = (slot: RemakeSlot) => `{{ref ${replace.indexOf(slot) + 2}}}`;
  const camera = [known(scene.annotation?.shotSize) && `景别：${known(scene.annotation?.shotSize)}`, known(scene.annotation?.cameraAngle) && `机位：${known(scene.annotation?.cameraAngle)}`].filter(Boolean).join("；");
  return [
    "{{ref 1}} 是构图参考，只采用景别、机位、构图、人物姿势，以及物体的位置和大小关系；不采用其中人物的长相、发型和服装，也不采用品牌标识、文字、箭头、贴纸和水印。",
    replace.includes("person") ? `${number("person")} 是人物，长相、发型、体型和穿着以它为准，不采用它的姿势和背景。` : "人物改为一位原创人物，长相和发型与构图参考明显不同。",
    replace.includes("product") ? `${number("product")} 是产品，外形、颜色、材质和图案以它为准，替换构图参考里对应的产品；大小按真实比例。` : "",
    replace.includes("scene") ? `${number("scene")} 是场景，背景和光线以它为准，人物脚下有接触阴影。` : "背景沿用构图参考的空间结构，去掉原有的文字和标识。",
    camera && `${camera}。`,
    "生成一张完整、干净的写实照片，人物与场景光线一致，手指和肢体自然，画面里没有文字。",
  ].filter(Boolean).join("\n");
}

/** 套结构的出图提示词：只沿用景别和机位，画面、人物、产品都按新脚本。 */
export function scriptImagePrompt(scene: AnalysisScene, shot: ScriptShot, replace: RemakeSlot[]) {
  const number = (slot: RemakeSlot) => `{{ref ${replace.indexOf(slot) + 1}}}`;
  const camera = [known(scene.annotation?.shotSize) && `景别：${known(scene.annotation?.shotSize)}`, known(scene.annotation?.cameraAngle) && `机位：${known(scene.annotation?.cameraAngle)}`].filter(Boolean).join("；");
  return [
    `画面：${shot.picture}`,
    shot.action && `人物动作：${shot.action}`,
    camera && `${camera}。`,
    replace.includes("person") ? `${number("person")} 是人物，长相、发型、体型和穿着以它为准，不采用它的姿势和背景。` : "",
    replace.includes("product") ? `${number("product")} 是产品，外形、颜色、材质和图案以它为准，大小按真实比例。` : "",
    replace.includes("scene") ? `${number("scene")} 是场景，背景和光线以它为准，人物脚下有接触阴影。` : "",
    "生成一张完整、干净的写实照片，人物与场景光线一致，手指和肢体自然，画面里没有文字。",
  ].filter(Boolean).join("\n");
}

export function videoPrompt(scene: AnalysisScene, script?: ScriptShot) {
  const action = script?.action || known(scene.annotation?.action), movement = known(scene.annotation?.movement);
  return [
    "以 {{ref 1}} 为第一帧，全程保持人物、产品、场景和构图一致。",
    `动作：${action || "人物延续当前姿势，做小幅、自然的动作"}。`,
    `镜头：${movement || "固定机位"}。`,
    "人物嘴唇闭合不说话，画面里没有文字，手指和肢体自然，没有变形和重影。",
  ].join("\n");
}

export function useRemake(getState: () => RemakeState | undefined, setState: (state: RemakeState) => void) {
  const { node } = useNode();
  const flow = useVueFlow();
  const { addNodes, addEdges, removeNodes, findNode, getNodes, nodeTypes } = flow;
  const callTool = useNodeToolsContext(flow);
  const running = ref<RemakeStage>();
  const failures = ref<string[]>([]);
  let stopped = false;

  function media(id: string | undefined, stage: RemakeStage): NodeMediaValue | undefined {
    const output = id ? findNode(id)?.data.outputs?.[outputKeys[stage]] : undefined;
    return output?.value && typeof output.value === "object" && "url" in output.value ? output.value as NodeMediaValue : undefined;
  }
  const progress = computed(() => {
    const state = getState();
    if (!state) return;
    const images = state.shots.filter(shot => findNode(shot.image)), videos = state.shots.filter(shot => shot.video && findNode(shot.video));
    return {
      images: { done: images.filter(shot => media(shot.image, "image")).length, total: images.length },
      videos: { done: videos.filter(shot => media(shot.video, "video")).length, total: videos.length },
      emptySlots: [...new Set(images.flatMap(shot => shot.slots))].filter(slot => !media(slot, "image")).map(slot => String(findNode(slot)?.data.label ?? "已删除的参考图")),
    };
  });

  /** 在素材右侧搭出“我的人物 / 产品 / 场景”三个入口和每个镜头的出图、出视频节点，只搭流程，不生成。 */
  function build(result: AnalysisResult, plan: RemakePlan, keyframeNodes: Map<number, string>) {
    const replace = remakeSlots.filter(slot => plan.replace.includes(slot));
    const required = ["canvasGroup", "remote-imageNode", "remote-imageGenerationNode", ...(plan.shots.some(shot => shot.video) ? ["remote-videoGenerationNode"] : [])];
    if (required.some(type => !nodeTypes?.value?.[type])) throw new Error("请先启用图片、图片生成和视频生成节点插件");
    if (!plan.shots.length) throw new Error("请至少选择一个镜头");
    const script = plan.script && new Map(plan.script.map(shot => [shot.index, shot]));
    const scenes = new Map(result.scenes.map(scene => [scene.index, scene]));
    const nodes: Node[] = [], edges: Edge[] = [];
    const connect = (source: string, target: string) => edges.push({ id: crypto.randomUUID(), source, sourceHandle: "image", target, targetHandle: "in" });
    const cell = Math.max(238, Math.max(180, 240 * result.width / Math.max(1, result.height)) + 18), rowHeight = 320, slotWidth = 280;
    const slots: Partial<Record<RemakeSlot, string>> = {};
    // 重新分析后镜头变了，之前搭的不再计入；同一批镜头里分几次搭则累加，重复的镜头以最新一次为准。
    const earlier = (getState()?.shots ?? []).filter(shot => findNode(shot.image) && scenes.get(shot.index)?.start === shot.start && scenes.get(shot.index)?.end === shot.end);
    const batch = new Set(earlier.flatMap(shot => shot.slots[0] ?? [])).size + 1;
    // 放在本节点生成的全部素材右侧，顶部对齐本节点。
    const owned = getNodes.value.filter(other => other.id === node.id || other.data.frameAnalysisResult?.ownerId === node.id || other.data.frameRemake?.ownerId === node.id);
    const right = Math.max(...owned.map(other => other.computedPosition.x + (other.dimensions.width || 320)));
    const x = right + 120, y = node.computedPosition.y;
    replace.forEach((slot, index) => {
      const id = slots[slot] = crypto.randomUUID();
      nodes.push({ id, type: "remote-imageNode", position: { x, y: y + index * rowHeight }, data: { label: `${slotLabels[slot]}${batch > 1 ? ` ${batch}` : ""}`, frameRemake: { ownerId: node.id, kind: slot } } });
    });
    const left = x + (replace.length ? slotWidth + 80 : 0), perGroup = 8, unitsPerRow = 4, unit = cell + 28;
    const shots: RemakeState["shots"] = [];
    let top = y;
    for (let offset = 0; offset < plan.shots.length; offset += perGroup) {
      const items = plan.shots.slice(offset, offset + perGroup), groupId = crypto.randomUUID();
      // 只出图的镜头占一格，要出视频的占两格，依次排满再换行。
      let column = 0, row = 0, widest = 0;
      const places = items.map(item => {
        const span = item.video ? 2 : 1;
        if (column + span > unitsPerRow) { column = 0; row++; }
        const place = { x: 24 + column * unit, y: 44 + row * rowHeight };
        column += span;
        widest = Math.max(widest, column);
        return place;
      });
      const height = (row + 1) * rowHeight + 52;
      nodes.push({
        id: groupId, type: "canvasGroup", connectable: false, expandParent: false, position: { x: left, y: top },
        style: { width: `${widest * unit + 20}px`, height: `${height}px` },
        data: { label: `复刻镜头 ${String(items[0].index).padStart(2, "0")}–${String(items.at(-1)!.index).padStart(2, "0")}` },
      });
      top += height + 48;
      items.forEach((item, index) => {
        const scene = scenes.get(item.index), keyframe = keyframeNodes.get(item.index);
        const written = script?.get(item.index);
        if (!scene || (script && !written)) throw new Error("脚本和镜头对不上，请重新写脚本");
        if (!script && !keyframe) throw new Error("关键帧素材已被删除，请重新分析后再搭建");
        const prefix = `R${String(item.index).padStart(2, "0")}`, image = crypto.randomUUID();
        const position = places[index];
        const sources = [...(script ? [] : [keyframe!]), ...replace.map(slot => slots[slot]!)];
        nodes.push({ id: image, type: "remote-imageGenerationNode", parentNode: groupId, expandParent: false, position, data: {
          label: `${prefix} · 出图`, prompt: written ? scriptImagePrompt(scene, written, replace) : imagePrompt(scene, replace), frameRemake: { ownerId: node.id, kind: "image", sceneIndex: item.index },
          referenceOrder: { in: sources.map(source => referenceKey(source, "image")) },
        } });
        sources.forEach(source => connect(source, image));
        const shot: RemakeState["shots"][number] = { index: item.index, start: scene.start, end: scene.end, image, slots: replace.map(slot => slots[slot]!) };
        if (item.video) {
          shot.video = crypto.randomUUID();
          nodes.push({ id: shot.video, type: "remote-videoGenerationNode", parentNode: groupId, expandParent: false, position: { x: position.x + unit, y: position.y }, data: {
            label: `${prefix} · 出视频`, prompt: videoPrompt(scene, written), generateAudio: false, frameRemake: { ownerId: node.id, kind: "video", sceneIndex: item.index },
          } });
          connect(image, shot.video);
        }
        shots.push(shot);
      });
    }
    const ids = nodes.map(item => item.id);
    try {
      addNodes(nodes);
      addEdges(edges);
    } catch (error) {
      removeNodes(ids, true, false);
      throw error;
    }
    const replaced = new Set(shots.map(shot => shot.index));
    setState({ shots: [...earlier.filter(shot => !replaced.has(shot.index)), ...shots].sort((left, right) => left.index - right.index) });
    return { ids, slots, shots };
  }

  /** 还没有结果、并且上游已经就绪的镜头。 */
  function pending(stage: RemakeStage, only?: number[]) {
    const state = getState();
    if (!state) throw new Error("请先搭建复刻流程");
    const ready = (shot: RemakeState["shots"][number]) => stage === "video" ? !!media(shot.image, "image") : shot.slots.every(slot => media(slot, "image"));
    const empty = progress.value!.emptySlots;
    // 分几套搭时，先放好图的那一套可以先生成。
    if (stage === "image" && empty.length && !state.shots.some(ready)) throw new Error(`请先在画布上放好：${empty.join("、")}`);
    return state.shots.flatMap(shot => {
      const id = shot[stage];
      if (!id || !findNode(id) || media(id, stage) || (only && !only.includes(shot.index)) || !ready(shot)) return [];
      return [{ id, index: shot.index, seconds: shot.end - shot.start }];
    });
  }

  async function call<T = Record<string, unknown>>(nodeId: string, name: string, args: Record<string, unknown> = {}) {
    return await callTool().call({ nodeId, name: `node:${name}`, args } as Parameters<ReturnType<typeof callTool>["call"]>[0]) as T;
  }

  /** 用用户选定的模型批量生成。每个节点先确认模型设置成功再提交；连续失败时停下，避免一路失败一路提交。 */
  async function generate(stage: RemakeStage, targets: ReturnType<typeof pending>, model: NodeMediaModel, size: { width: number; height: number }) {
    if (running.value) throw new Error("正在批量生成，请等待完成或先停止");
    running.value = stage;
    failures.value = [];
    stopped = false;
    const queue = [...targets], videoRatios = [...new Set((model.durationResolutionMap ?? []).flatMap(item => item.ratio ?? []))];
    let failedInRow = 0, done = 0;
    const work = async () => {
      for (let target = queue.shift(); target && !stopped; target = queue.shift()) {
        try {
          const identity = { providerId: model.providerId, modelId: model.modelId };
          const settings = stage === "image" ? { ...identity, ...(model.imageSizes?.includes("2K") ? { size: "2K" } : {}), ...(model.imageRatios?.length ? { ratio: closestRatio(model.imageRatios, size.width, size.height) } : {}) }
            : { ...identity, duration: fittingDuration(model, target.seconds), resolution: fittingResolution(model, fittingDuration(model, target.seconds)), ...(videoRatios.length ? { ratio: closestRatio(videoRatios, size.width, size.height) } : {}) };
          const { config } = await call<{ config: { providerId: string; modelId: string } }>(target.id, "setConfig", settings);
          if (config.modelId !== model.modelId) throw new Error("模型设置没有生效，已停止提交");
          if (stopped) break;
          await call(target.id, stage === "image" ? "generateImage" : "generateVideo");
          let status: { status: string; error?: string };
          do {
            await new Promise(resolve => setTimeout(resolve, 2000));
            if (!findNode(target.id)) throw new Error("节点已删除");
            status = await call(target.id, "getGenerationStatus");
          } while (status.status === "running");
          if (!media(target.id, stage)) throw new Error(status.error || "没有生成结果");
          failedInRow = 0;
          done++;
        } catch (error) {
          failures.value.push(`R${String(target.index).padStart(2, "0")}：${error instanceof Error ? error.message : String(error)}`);
          if (++failedInRow >= 3) stopped = true;
        }
      }
    };
    try { await Promise.all(Array.from({ length: Math.min(4, targets.length) }, work)); } finally { running.value = undefined; }
    return { done, failed: failures.value.length, stopped };
  }
  function stop() { stopped = true; }

  /** 按原片节奏合成：有视频用视频，没有就用图片；缺素材的镜头沿用前一个画面。 */
  async function compose(result: AnalysisResult, options: { source: string; workspaceDirectory: string; workspace: WorkspaceFiles; sound: boolean; signal: AbortSignal; onProgress: (percent: number) => void }) {
    const state = getState();
    if (!state) throw new Error("请先搭建复刻流程");
    const shots: { path: string; kind: RemakeStage; start: number; end: number }[] = [];
    let missing = 0;
    const selected = state.shots.filter(shot => findNode(shot.image)).sort((left, right) => left.start - right.start);
    for (const [index, shot] of selected.entries()) {
      const end = selected[index + 1]?.start ?? result.duration, video = media(shot.video, "video"), file = video ?? media(shot.image, "image");
      if (file) shots.push({ path: file.url, kind: video ? "video" : "image", start: shots.length ? shot.start : 0, end });
      else {
        missing++;
        if (shots.length) shots.at(-1)!.end = end;
      }
    }
    if (!shots.length) throw new Error("还没有任何镜头出图，先生成再合成");
    if (!nodeTypes?.value?.["remote-videoNode"]) throw new Error("请先启用视频节点插件");
    const id = crypto.randomUUID(), directory = `assets/${id}`, output = `${directory}/result.mp4`;
    await options.workspace.mkdir("assets").catch(error => { if (error?.response?.data?.data?.code !== "EEXIST") throw error; });
    await options.workspace.mkdir(directory);
    try {
      await runMediaModelJob("breakdown", { directory: options.workspaceDirectory, source: options.source, output, options: { operation: "compose", sound: options.sound, shots } }, options.signal, options.onProgress);
      options.signal.throwIfAborted();
      const mine = getNodes.value.filter(other => other.data.frameRemake?.ownerId === node.id || state.shots.some(shot => findNode(shot.image)?.parentNode === other.id));
      const x = Math.max(node.computedPosition.x, ...mine.map(other => other.computedPosition.x + (other.dimensions.width || 320))) + 120;
      const previous = mine.filter(other => other.data.frameRemake?.kind === "result").length;
      addNodes([{ id, type: "remote-videoNode", position: { x, y: node.computedPosition.y + previous * 40 }, data: {
        label: `复刻成片${previous ? ` ${previous + 1}` : ""}`, frameRemake: { ownerId: node.id, kind: "result" }, outputs: { video: { dataType: "VIDEO", value: { url: output, mimeType: "video/mp4" } } },
      } }]);
      await nextTick();
    } catch (error) {
      await options.workspace.remove(directory, true).catch(() => {});
      throw error;
    }
    return { nodeId: id, path: output, missing };
  }

  /** 把脚本放成一个文本节点，便于修改、配音和发布。 */
  function addScript(text: string) {
    if (!nodeTypes?.value?.["remote-textNode"]) return;
    const id = crypto.randomUUID();
    addNodes([{ id, type: "remote-textNode", position: { x: node.computedPosition.x, y: node.computedPosition.y + (node.dimensions.height || 360) + 60 },
      data: { label: "改写脚本", frameRemake: { ownerId: node.id, kind: "script" }, outputs: { text: { dataType: "STRING", value: text } } } }]);
    return id;
  }

  return { addScript, build, compose, failures, generate, pending, progress, running, stop };
}
