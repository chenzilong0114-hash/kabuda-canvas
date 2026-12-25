<template>
  <el-dialog v-model="visible" title="换人换物" width="min(640px, calc(100vw - 32px))" alignCenter appendToBody destroyOnClose>
    <div class="videoSwap nodrag nopan nowheel" @pointerdown.stop @mousedown.stop @dblclick.stop @keydown.stop>
      <p class="intro">动作、运镜和节奏跟原片一样，只把你选的几样换成自己的图。</p>
      <div v-if="advice || checking" class="advice" :class="advice?.level" role="status">
        <span v-if="!advice">正在看这条视频适不适合…</span>
        <template v-else>
          <span>{{ advice.text }}</span>
          <span class="hint">{{ advice.advice }}</span>
          <el-button v-if="advice.action" size="small" @click="leave(advice.action)">{{ advice.action === 'frames' ? '去逐帧拉片' : '去截取片段' }}</el-button>
        </template>
      </div>
      <ul class="items">
        <li v-for="(item, index) in items" :key="item.key">
          <button type="button" class="picture" :class="{ filled: item.choice }" :aria-label="item.choice ? '换一张图' : '从画布选图'" :title="item.choice?.name" @click="picking = index">
            <mediaChoicePreview v-if="item.choice" :media="item.choice.media" :name="item.choice.name" />
            <span v-else><icon-photo-plus :size="20" aria-hidden="true" />选图</span>
          </button>
          <div class="itemFields">
            <strong>{{ translate(kindLabels[item.kind]) }}</strong>
            <el-input v-model="item.what" maxlength="60" :placeholder="translate(kindHints[item.kind])" :aria-label="t`原片里的${translate(kindLabels[item.kind])}`" />
          </div>
          <el-button text :icon="IconX" :disabled="items.length === 1" aria-label="去掉这一项" title="去掉这一项" @click="items.splice(index, 1)" />
        </li>
      </ul>
      <div class="adds">
        <span class="hint">再换一样</span>
        <el-button v-for="kind in swapKinds" :key="kind" size="small" :icon="IconPlus" :disabled="items.length >= maximumItems" @click="add(kind)">{{ translate(kindLabels[kind]) }}</el-button>
      </div>
      <el-input v-model="note" type="textarea" :rows="2" maxlength="500" placeholder="还有什么要求，可以不填。例如：包脱手时里面的东西飞出来" aria-label="补充要求" />
      <label class="modelRow">
        <span>模型</span>
        <modelSelect v-model="modelKey" :empty="!usable.length" class="modelSelect" filterable clearable :loading="loading" placeholder="选择模型，也可以搭好后再选" aria-label="视频模型" noDataText="没有能同时接收原片和这些图的模型">
          <template #label="{ label }"><modelLabel :label="label" :providerId="model?.providerId" :modelId="model?.modelId" /></template>
          <el-option v-for="choice in usable" :key="getNodeModelKey(choice)" :value="getNodeModelKey(choice)" :label="choice.label">
            <modelLabel :label="choice.label" :providerId="choice.providerId" :modelId="choice.modelId" />
          </el-option>
        </modelSelect>
      </label>
      <p class="hint">只列出能看懂参考视频的模型。人物图用一张三视图最稳，正面、侧面、背面都有。成片会沿用原片的场景和构图，商用前请确认有权使用原片。</p>
    </div>
    <template #footer>
      <div class="swapFooter">
        <span class="hint">这一步只搭流程，不花钱。</span>
        <el-button @click="visible = false">取消</el-button>
        <el-button type="primary" :loading="building" @click="submit">搭到画布</el-button>
      </div>
    </template>
  </el-dialog>
  <mediaCanvasGallery v-if="picking !== undefined" :choices="choices" :order="pickedOrder" @choose="choose" @close="picking = undefined" />
</template>

<script setup lang="ts">
import { computed, inject, nextTick, onScopeDispose, ref, shallowRef } from "vue";
import { useNode, useVueFlow, type Edge, type Node } from "@vue-flow/core";
import { ElButton, ElDialog, ElInput, ElOption } from "element-plus";
import { IconPhotoPlus, IconPlus, IconX } from "@tabler/icons-vue";
import { markMessages, t, translate } from "@toonflow/i18n/vue";
import { findNodeModel, getNodeModelKey, isNodeOutput, useNodeAi, useNodeModelMemory, type NodeMediaModel, type NodeMediaValue } from "@toonflow/nodes-scaffold/runtime";
import mediaCanvasGallery, { type CanvasChoice } from "@toonflow/node-shared/mediaCanvasGallery";
import mediaChoicePreview from "@toonflow/node-shared/mediaChoicePreview";
import modelLabel from "@toonflow/node-shared/modelLabel";
import modelSelect from "@toonflow/node-shared/modelSelect";
import { acceptsVideoReference, closestRatio, fittingDuration, fittingResolution } from "@toonflow/node-shared/modelFit";
import { showNodeError } from "@toonflow/node-shared/showNodeError";
import { checkMotion } from "../motionReport";
import { swapAdvice, swapKinds, swapPrompt, type SwapAdvice, type SwapKind, type SwapPlan } from "../videoSwap";

type ImageChoice = CanvasChoice & { handle: string };
type Row = { key: string; kind: SwapKind; what: string; choice?: ImageChoice };

const props = defineProps<{ file?: NodeMediaValue; src: string }>();
const emit = defineEmits<{ leave: [action: "frames" | "trim"] }>();
const maximumItems = 9;
const kindLabels = markMessages({ person: "人物", product: "产品", clothes: "衣服", scene: "场景" });
const kindHints = markMessages({ person: "原片里的谁，不填就是主角", product: "原片里的什么，例如：手里的咖啡", clothes: "谁的衣服，不填就是主角的", scene: "不填就换整个背景" });
const newLabels = markMessages({ person: "我的人物", product: "我的产品", clothes: "我的衣服", scene: "我的场景" });

const { node } = useNode();
const { addNodes, addEdges, removeNodes, findNode, getNodes, nodeTypes, removeSelectedElements, addSelectedNodes, nodesSelectionActive, fitView, setCenter } = useVueFlow();
const ai = useNodeAi();
const modelMemory = useNodeModelMemory("video");
const getDirectory = inject<() => string>("workspaceDirectory", () => "");
const getCanvas = inject<(() => { id: string } | undefined) | undefined>("canvas", undefined);
const batchHistory = inject<(action: () => Promise<void>) => Promise<void>>("batchCanvasHistory", action => action());
const visible = ref(false);
const building = ref(false);
const loading = ref(false);
const checking = ref(false);
const advice = shallowRef<SwapAdvice>();
const items = ref<Row[]>([]);
const note = ref("");
const modelKey = ref("");
const picking = ref<number>();
const models = shallowRef<NodeMediaModel[]>([]);
let controller: AbortController | undefined;
onScopeDispose(() => controller?.abort());

const usable = computed(() => models.value.filter(item => acceptsVideoReference(item, items.value.length)));
const model = computed(() => findNodeModel(usable.value, modelKey.value));
const choices = computed<ImageChoice[]>(() => getNodes.value.flatMap(other => {
  if (other.id === node.id) return [];
  return Object.entries(other.data.outputs ?? {}).flatMap(([handle, output]) => {
    if (!isNodeOutput(output) || output.dataType !== "IMAGE" || !output.value) return [];
    const name = String(other.data.label || translate("图片"));
    return [{ key: `${other.id}/${handle}`, nodeId: other.id, handle, name, title: name, connected: false, media: output.value }];
  });
}));
const pickedOrder = computed(() => new Map(items.value.flatMap((item, index) => item.choice ? [[item.choice.key, index + 1] as [string, number]] : [])));

function add(kind: SwapKind) {
  items.value.push({ key: crypto.randomUUID(), kind, what: "" });
}

function choose(entry: CanvasChoice) {
  const row = items.value[picking.value!];
  if (row) row.choice = choices.value.find(choice => choice.key === entry.key);
  picking.value = undefined;
}

function leave(action: "frames" | "trim") {
  visible.value = false;
  emit("leave", action);
}

async function loadModels() {
  loading.value = true;
  try {
    models.value = (await ai.getMediaModels()).filter(item => item.type === "video");
  } finally {
    loading.value = false;
  }
}

function open() {
  if (!props.file) return;
  if (!items.value.length) add("product");
  visible.value = true;
  advice.value = undefined;
  void loadModels().then(() => {
    // 只沿用用户上次手动选过、并且这次能用的模型。
    if (!modelKey.value && findNodeModel(usable.value, modelMemory.get())) modelKey.value = modelMemory.get();
  }, error => showNodeError(error, "模型读取失败"));
  controller?.abort();
  const { signal } = controller = new AbortController();
  checking.value = true;
  // 只是提醒：读取失败（格式不支持、远程模式）时照常可以搭。
  checkMotion(getDirectory(), props.file.url, signal).then(report => { if (!signal.aborted) advice.value = swapAdvice(report); }, () => {})
    .finally(() => { if (!signal.aborted) checking.value = false; });
}

async function readSource() {
  const video = document.createElement("video");
  video.preload = "metadata";
  video.muted = true;
  try {
    return await new Promise<{ seconds: number; width: number; height: number } | undefined>(resolve => {
      const timer = setTimeout(() => resolve(undefined), 8000);
      const finish = (value?: { seconds: number; width: number; height: number }) => { clearTimeout(timer); resolve(value); };
      video.onloadedmetadata = () => finish(Number.isFinite(video.duration) && video.videoWidth ? { seconds: video.duration, width: video.videoWidth, height: video.videoHeight } : undefined);
      video.onerror = () => finish();
      video.src = props.src;
    });
  } finally {
    video.removeAttribute("src");
    video.load();
  }
}

/** 搭出生成节点：连好原片和替换图，写好提示词。没选图的项先放一个空图片节点。只搭流程，不生成。 */
async function build(plan: SwapPlan) {
  const source = props.file?.url, canvasId = getCanvas?.()?.id;
  if (!source) throw new Error("请先为视频节点选择视频");
  if (!plan.items.length) throw new Error("请至少选一样要换的");
  if (["remote-videoGenerationNode", "remote-imageNode"].some(type => !nodeTypes?.value?.[type])) throw new Error("请先启用图片和视频生成节点插件");
  if (plan.model && !models.value.length) await loadModels();
  const choice = plan.model ? findNodeModel(models.value, plan.model) : undefined;
  if (plan.model && !choice) throw new Error("所选模型不存在，请重新选择");
  if (choice && !acceptsVideoReference(choice, plan.items.length)) throw new Error(`${choice.label} 不能同时接收原片和 ${plan.items.length} 张图，请换一个模型`);
  const info = await readSource();
  const sourceOutput = Object.entries(node.data.outputs ?? {}).find(([, output]) => isNodeOutput(output) && output.dataType === "VIDEO")?.[0] ?? "video";
  const nodes: Node[] = [], edges: Edge[] = [], id = crypto.randomUUID(), emptySlots: string[] = [];
  const height = 320, slotWidth = 280, startX = node.computedPosition.x + (node.dimensions.width || 320) + 80;
  const missing = plan.items.filter(item => !item.source).length;
  const width = (missing ? slotWidth + 60 : 0) + 360, rows = Math.max(1, missing) * height;
  let y = node.computedPosition.y;
  for (const other of [...getNodes.value].sort((left, right) => left.computedPosition.y - right.computedPosition.y)) {
    const position = other.computedPosition, right = position.x + (other.dimensions.width || 320), bottom = position.y + (other.dimensions.height || 300);
    if (position.x < startX + width && right > startX && position.y < y + rows && bottom > y) y = bottom + 40;
  }
  const connections = [{ source: node.id, sourceHandle: sourceOutput }, ...plan.items.map(item => {
    if (item.source) {
      const picked = findNode(item.source.nodeId)?.data.outputs?.[item.source.handle];
      if (!isNodeOutput(picked) || picked.dataType !== "IMAGE") throw new Error("选中的图片已被删除，请重新选择");
      return { source: item.source.nodeId, sourceHandle: item.source.handle };
    }
    const slot = crypto.randomUUID();
    nodes.push({ id: slot, type: "remote-imageNode", position: { x: startX, y: y + emptySlots.length * height }, data: { label: translate(newLabels[item.kind]) } });
    emptySlots.push(slot);
    return { source: slot, sourceHandle: "image" };
  })];
  // 同一张图换两样时，画布只会有一条连线，提示词编号也要跟着合并。
  const unique = [...new Map(connections.map(item => [`${item.source}/${item.sourceHandle}`, item])).values()];
  const prompt = swapPrompt(plan.items, plan.note).replace(/\{\{ref (\d+)\}\}/g, (_, number) => {
    const target = connections[Number(number) - 1]!;
    return `{{ref ${unique.findIndex(item => item.source === target.source && item.sourceHandle === target.sourceHandle) + 1}}}`;
  });
  const duration = choice && info ? fittingDuration(choice, info.seconds - 0.2) : undefined;
  const ratios = [...new Set((choice?.durationResolutionMap ?? []).flatMap(item => item.ratio ?? []))];
  const label = `${node.data.label || translate("视频")} · ${translate("换人换物")}`;
  nodes.push({ id, type: "remote-videoGenerationNode", position: { x: startX + (missing ? slotWidth + 60 : 0), y }, data: {
    label, prompt, referenceOrder: { in: unique.map(item => encodeURIComponent(JSON.stringify([item.source, item.sourceHandle]))) },
    ...(info && { ratio: closestRatio(ratios.length ? ratios : ["9:16", "16:9", "1:1", "3:4", "4:3"], info.width, info.height) }),
    ...(choice && { model: getNodeModelKey(choice), resolution: fittingResolution(choice, duration), ...(duration && { duration }) }),
  } });
  for (const item of unique) edges.push({ id: crypto.randomUUID(), ...item, target: id, targetHandle: "in" });
  await batchHistory(async () => {
    const ids = nodes.map(item => item.id);
    try {
      addNodes(nodes);
      await nextTick();
      if (getCanvas?.()?.id !== canvasId || props.file?.url !== source || !findNode(node.id) || !findNode(id)) throw new Error("画布或视频已变化，请重新操作");
      addEdges(edges);
    } catch (error) {
      removeNodes(ids, true, false);
      throw error;
    }
  });
  const created = findNode(id);
  if (created) {
    removeSelectedElements();
    addSelectedNodes([created]);
    nodesSelectionActive.value = false;
    await nextTick();
    const target = nodes.at(-1)!.position;
    if (!await fitView({ nodes: nodes.map(item => item.id), padding: 0.4, maxZoom: 1, duration: 200 })) await setCenter(target.x + 160, target.y + 260, { zoom: 0.9, duration: 200 });
  }
  return { nodeId: id, label, prompt, emptySlots, duration };
}

async function submit() {
  if (building.value) return;
  building.value = true;
  try {
    await build({
      items: items.value.map(({ kind, what, choice }) => ({ kind, what, ...(choice && { source: { nodeId: choice.nodeId, handle: choice.handle } }) })),
      note: note.value, model: model.value ? modelKey.value : undefined,
    });
    if (model.value) modelMemory.set(modelKey.value);
    visible.value = false;
  } catch (error) {
    showNodeError(error, "搭建换人换物流程失败");
  } finally {
    building.value = false;
  }
}

defineExpose({ open, build, building, loadModels, models });
</script>

<style scoped lang="scss">
.videoSwap {
  display: grid;
  gap: 14px;
  .intro { margin: 0; color: var(--el-text-color-regular); }
  .advice {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 10px;
    padding: 9px 12px;
    border-radius: var(--el-border-radius-base);
    background: var(--el-fill-color-light);
    font-size: 13px;
    line-height: 1.6;
    &.warn { background: var(--el-color-warning-light-9); }
    &.fail { background: var(--el-color-danger-light-9); }
    .el-button { margin-left: auto; }
  }
  .items {
    display: grid;
    gap: 10px;
    max-height: 40vh;
    margin: 0;
    padding: 2px;
    overflow-y: auto;
    list-style: none;
    li { display: flex; align-items: center; gap: 12px; }
    .picture {
      flex: none;
      display: grid;
      place-items: center;
      width: 72px;
      height: 72px;
      padding: 0;
      overflow: hidden;
      border: 1px dashed var(--el-border-color);
      border-radius: var(--el-border-radius-base);
      background: var(--el-fill-color-blank);
      color: var(--el-text-color-secondary);
      font: inherit;
      font-size: 12px;
      cursor: pointer;
      &.filled { border-style: solid; }
      &:hover { border-color: var(--el-color-primary); color: var(--el-color-primary); }
      &:focus-visible { outline: 2px solid var(--el-color-primary); outline-offset: 1px; }
      > span:not(.mediaChoicePreview) { display: grid; justify-items: center; gap: 4px; }
      .mediaChoicePreview { width: 100%; height: 100%; }
    }
    .itemFields { flex: 1; min-width: 0; display: grid; gap: 6px; strong { font-size: 13px; } }
  }
  .adds { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; .el-button { margin: 0; } }
  .modelRow { display: flex; align-items: center; gap: 12px; .modelSelect { flex: 1; min-width: 0; } }
}
.hint { margin: 0; color: var(--el-text-color-secondary); font-size: 12px; line-height: 1.6; }
.swapFooter { display: flex; align-items: center; gap: 8px; .hint { margin-right: auto; } .el-button { margin: 0; } }
</style>
