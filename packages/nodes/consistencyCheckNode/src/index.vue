<template>
  <nodeSkeleton
    v-bind="nodeProps"
    :titleDetail="titleBadge"
    :processing="running"
    v-model:bottomVisible="node.selected"
    :topVisible="node.selected"
    topWidth="max-content"
    :bottomWidth="680"
    :style="{ width: '360px' }">
    <template #topActions>
      <el-button :icon="IconFileText" text :disabled="!report" title="完整质检报告" aria-label="完整质检报告" @click.stop="reportVisible = true">详细报告</el-button>
      <el-button :icon="IconWand" text :disabled="!report || running" title="对最低分或当前选中项一键派生修复生图节点" aria-label="派生修复节点" @click.stop="spawnRepairForTarget()">派生修复节点</el-button>
    </template>

    <div class="consistencyBody nodrag nopan nowheel" @pointerdown.stop @dblclick.stop>
      <div class="connectionBar">
        <div class="slotPill" :class="{ active: anchorImages.length > 0 || anchorNotes.length > 0 }">
          <icon-shield-check :size="14" aria-hidden="true" />
          <span>基准锚点：{{ anchorImages.length ? `${anchorImages.length} 图` : anchorNotes.length ? `${anchorNotes.length} 文本` : candidateImages.length >= 2 ? '首图作基准' : '未连接' }}</span>
        </div>
        <div class="slotPill" :class="{ active: candidateImages.length > 0 }">
          <icon-photo :size="14" aria-hidden="true" />
          <span>待检图片：{{ candidateImages.length }} 张</span>
        </div>
      </div>

      <div v-if="candidatePreviewUrls.length" class="thumbGrid">
        <button
          v-for="(url, idx) in candidatePreviewUrls"
          :key="idx"
          type="button"
          class="thumbItem"
          :class="[report?.items[idx]?.verdict, { selected: activeCandidateIndex === idx }]"
          :title="`点击切换查看待检图 #${idx + 1}`"
          @click="selectCandidate(idx)">
          <img v-if="url" :src="url" :alt="`待检图 #${idx + 1}`" />
          <div v-else class="thumbLoading">#{{ idx + 1 }}</div>
          <span class="thumbIdx">#{{ idx + 1 }}</span>
          <span v-if="report?.items[idx]" class="thumbScore" :class="report.items[idx]!.verdict">
            {{ report.items[idx]!.overallScore }}
          </span>
        </button>
      </div>
      <div v-else class="emptyState">
        <icon-shield-check :size="40" stroke="1.35" aria-hidden="true" />
        <strong>连接图片开始一致性核验</strong>
        <span>左侧上方连入「基准定妆/原图」，下方连入「待检生成图」</span>
      </div>

      <div v-if="running" class="runningBanner" role="status" aria-live="polite">
        <icon-sparkles class="spinIcon" :size="16" aria-hidden="true" />
        <span>视觉裁判正在逐像素比对五维一致性…</span>
      </div>

      <div v-else-if="activeAuditItem && report" class="resultCard">
        <div class="resultHeader">
          <div class="scoreHeadline">
            <strong class="bigScore" :class="activeAuditItem.verdict">{{ activeAuditItem.overallScore }}</strong>
            <span class="scoreUnit">分</span>
            <el-tag size="small" :type="verdictTag(activeAuditItem.verdict)">
              {{ activeAuditItem.verdict === "pass" ? "一致通过" : activeAuditItem.verdict === "warn" ? "轻微偏差" : "需修复" }}
            </el-tag>
          </div>
          <el-button size="small" type="primary" plain :icon="IconWand" @click="spawnRepairNode(activeCandidateIndex)">
            一键修复 #{{ activeAuditItem.index }}
          </el-button>
        </div>

        <p class="summaryLine">{{ activeAuditItem.summary }}</p>

        <div class="miniDimensions">
          <div v-for="(label, key) in currentPreset.dimensionLabels" :key="key" class="miniDim">
            <span>{{ label }}</span>
            <b>{{ activeAuditItem.dimensions[key] }}</b>
          </div>
        </div>

        <ul v-if="activeAuditItem.issues.length" class="compactIssues">
          <li v-for="(issue, iIdx) in activeAuditItem.issues.slice(0, 3)" :key="iIdx">{{ issue }}</li>
        </ul>
      </div>

      <p v-if="errorMessage" class="errorNotice" role="alert">{{ errorMessage }}</p>
    </div>

    <template #bottom>
      <el-card class="controlCard nodrag nopan nowheel" shadow="never" :bodyStyle="{ padding: '14px 16px 12px' }" @pointerdown.stop @dblclick.stop>
        <div class="presetRow">
          <el-segmented v-model="state.preset" :options="presetOptions" size="small" :disabled="running" ariaLabel="检查场景" />
          <div class="thresholdBox">
            <span>达标线</span>
            <el-input-number v-model="state.passThreshold" size="small" :min="50" :max="99" :step="5" controlsPosition="right" :disabled="running" aria-label="达标分数线" />
          </div>
        </div>

        <div class="judgeQuickBar" aria-label="推荐视觉裁判模型">
          <span class="quickTitle">推荐裁判：</span>
          <button
            v-for="rec in recommendedJudgeModels"
            :key="rec.id"
            type="button"
            class="judgeChip"
            :class="{ active: selectedModel?.modelId === rec.id }"
            :disabled="running"
            :title="rec.title"
            @click="pickRecommendedJudge(rec.id)">
            {{ rec.badge }}
          </button>
        </div>

        <el-input
          v-model="state.focus"
          type="textarea"
          :autosize="{ minRows: 2, maxRows: 4 }"
          :disabled="running"
          placeholder="可选：补充重点核查细节（例如：左眼下方泪痣、外套金色纽扣数量、商品 Logo 字母拼写、冷暖主光方向…）"
          aria-label="一致性核查重点" />

        <div class="controlFooter">
          <modelSelect
            :modelValue="selectedModel ? state.model : ''"
            :empty="!models.length"
            class="modelSelect"
            filterable
            :loading="modelsLoading"
            :disabled="running"
            placeholder="选择多模态视觉推理模型"
            aria-label="视觉推理模型"
            noDataText="请先在设置中登录 Kabuda AI"
            placement="top-start"
            @update:modelValue="selectJudgeModel"
            @visibleChange="(opened: boolean) => opened && loadModels()">
            <template v-if="!selectedModel" #prefix><icon-sparkles :size="17" /></template>
            <template #label="{ label }"><modelLabel :label="label" :providerId="selectedModel?.providerId" :modelId="selectedModel?.modelId" /></template>
            <el-option-group v-for="provider in modelGroups" :key="provider.id" :label="provider.label">
              <el-option v-for="item in provider.models" :key="item.modelId" :label="item.label" :value="getNodeModelKey(item)">
                <modelLabel :label="item.label" :providerId="item.providerId" :modelId="item.modelId" />
              </el-option>
            </el-option-group>
          </modelSelect>

          <div class="actionButtons">
            <el-button
              v-if="running"
              :icon="IconPlayerStop"
              @click="cancelAudit">
              停止
            </el-button>
            <el-button
              v-else
              class="runButton"
              type="primary"
              :icon="IconArrowUp"
              :disabled="!canRunAudit"
              title="开始多维视觉一致性检查"
              aria-label="开始一致性检查"
              @click="executeAudit">
              检查一致性
            </el-button>
          </div>
        </div>
      </el-card>
    </template>
  </nodeSkeleton>

  <reportDialog
    v-model="reportVisible"
    :report="report"
    :anchorUrls="anchorPreviewUrls"
    :candidateUrls="candidatePreviewUrls"
    @spawnRepair="spawnRepairNode"
    @selectBest="selectCandidate" />
</template>

<script setup lang="ts">
import { computed, inject, nextTick, onMounted, onScopeDispose, reactive, ref, shallowRef, watch } from "vue";
import { useVueFlow } from "@vue-flow/core";
import { ElButton, ElCard, ElInput, ElInputNumber, ElMessage, ElOption, ElOptionGroup, ElSegmented, ElTag } from "element-plus";
import { IconArrowUp, IconFileText, IconPhoto, IconPlayerStop, IconShieldCheck, IconSparkles, IconWand } from "@tabler/icons-vue";
import {
  getNodeModelKey,
  nodeSkeleton,
  nodeTools,
  useNode,
  useNodeInputs,
  useNodeModelMemory,
  useNodeModelSelection,
  z,
  type NodeAiModel,
  type NodeHandle,
  type NodeMediaModel,
  type NodeMediaValue,
} from "@toonflow/nodes-scaffold/runtime";
import { groupNodeModels } from "@toonflow/node-shared/groupNodeModels";
import modelLabel from "@toonflow/node-shared/modelLabel";
import modelSelect from "@toonflow/node-shared/modelSelect";
import {
  auditPresets,
  formatReportMarkdown,
  recommendedJudgeModels,
  runVisualConsistencyAudit,
  type AuditPresetKey,
  type ConsistencyAuditReport,
} from "./auditEngine";
import reportDialog from "./reportDialog.vue";

defineOptions({
  inheritAttrs: false,
  icon: IconShieldCheck,
  handles: [
    { id: "anchor", type: "target", dataType: ["IMAGE", "STRING"], label: "基准锚点（角色定妆 / 原图 / 设定文本）" },
    { id: "candidate", type: "target", dataType: "IMAGE", label: "待检图片（支持连入多张对比质检）" },
    { id: "image", type: "source", dataType: "IMAGE", label: "优选达标图片输出" },
    { id: "report", type: "source", dataType: "STRING", label: "质检报告与修复提示词输出" },
  ] satisfies NodeHandle[],
});

type PersistedAuditState = {
  preset: AuditPresetKey;
  passThreshold: number;
  focus: string;
  model: string;
  activeCandidateIndex: number;
  report?: ConsistencyAuditReport;
};

type ConsistencyNodeOutputs = {
  report: { dataType: "STRING"; value: string };
  image?: { dataType: "IMAGE"; value: NodeMediaValue };
};

const { id, node, nodeProps, outputs, ai, files, previewReady } = useNode<ConsistencyNodeOutputs>({
  label: "一致性检查",
  onModelsChanged: () => void loadModels(),
  outputs: {
    report: { dataType: "STRING", value: "" },
  },
});

const flow = useVueFlow();
const batchHistory = inject<(action: () => Promise<void>) => Promise<void>>("batchCanvasHistory", action => action());
const inputs = useNodeInputs();
const modelMemory = useNodeModelMemory("consistencyJudge");

const nodeData = node.data as typeof node.data & { consistencyAudit?: PersistedAuditState };
const saved = nodeData.consistencyAudit;
const state = reactive<PersistedAuditState>({
  preset: saved?.preset === "product" || saved?.preset === "styleSeries" ? saved.preset : "character",
  passThreshold: typeof saved?.passThreshold === "number" && saved.passThreshold >= 50 && saved.passThreshold <= 99 ? saved.passThreshold : 85,
  focus: typeof saved?.focus === "string" ? saved.focus : "",
  model: typeof saved?.model === "string" ? saved.model : "",
  activeCandidateIndex: typeof saved?.activeCandidateIndex === "number" && saved.activeCandidateIndex >= 0 ? saved.activeCandidateIndex : 0,
  report: saved?.report,
});
nodeData.consistencyAudit = state;

const report = shallowRef<ConsistencyAuditReport | undefined>(saved?.report);
const activeCandidateIndex = ref(state.activeCandidateIndex);
const reportVisible = ref(false);
const running = ref(false);
const errorMessage = ref("");
let activeController: AbortController | undefined;

const presetOptions = [
  { label: "角色 / IP 分镜", value: "character" },
  { label: "商品精修换景", value: "product" },
  { label: "系列画风统一", value: "styleSeries" },
];
const currentPreset = computed(() => auditPresets[state.preset]);

const anchorValues = computed(() => inputs.getTargetValues(id, "anchor"));
const candidateValues = computed(() => inputs.getTargetValues(id, "candidate"));

function extractImages(list: ReturnType<typeof inputs.getTargetValues>): NodeMediaValue[] {
  return list.flatMap(item =>
    item.dataType === "IMAGE" && item.value && typeof item.value === "object" && "url" in item.value && typeof (item.value as NodeMediaValue).url === "string"
      ? [item.value as NodeMediaValue]
      : [],
  );
}

const anchorImages = computed(() => extractImages(anchorValues.value));
const anchorNotes = computed(() =>
  anchorValues.value.flatMap(item => (item.dataType === "STRING" && typeof item.value === "string" && item.value.trim() ? [item.value.trim()] : [])),
);
const candidateImages = computed(() => extractImages(candidateValues.value));

const anchorPreviewUrls = ref<string[]>([]);
const candidatePreviewUrls = ref<string[]>([]);

// 响应式监听数组变化刷新缩略图 URL
watch([anchorImages, previewReady], async ([items, ready], _prev, onCleanup) => {
  let cancelled = false;
  const revokes: (() => void)[] = [];
  onCleanup(() => {
    cancelled = true;
    for (const fn of revokes) fn();
  });
  if (!ready || !items.length) {
    anchorPreviewUrls.value = [];
    return;
  }
  const ws = files.getWorkspaceFiles();
  const resolved = await Promise.all(items.map(async item => {
    try {
      if (ws.acquireUrl) {
        const shared = ws.acquireUrl(item.url, item.mimeType);
        revokes.push(() => shared.release());
        return await shared.url;
      }
      const buf = await ws.read(item.url);
      const u = URL.createObjectURL(new Blob([buf], { type: item.mimeType }));
      revokes.push(() => URL.revokeObjectURL(u));
      return u;
    } catch {
      return "";
    }
  }));
  if (!cancelled) anchorPreviewUrls.value = resolved;
}, { immediate: true });

watch([candidateImages, previewReady], async ([items, ready], _prev, onCleanup) => {
  let cancelled = false;
  const revokes: (() => void)[] = [];
  onCleanup(() => {
    cancelled = true;
    for (const fn of revokes) fn();
  });
  if (!ready || !items.length) {
    candidatePreviewUrls.value = [];
    return;
  }
  const ws = files.getWorkspaceFiles();
  const resolved = await Promise.all(items.map(async item => {
    try {
      if (ws.acquireUrl) {
        const shared = ws.acquireUrl(item.url, item.mimeType);
        revokes.push(() => shared.release());
        return await shared.url;
      }
      const buf = await ws.read(item.url);
      const u = URL.createObjectURL(new Blob([buf], { type: item.mimeType }));
      revokes.push(() => URL.revokeObjectURL(u));
      return u;
    } catch {
      return "";
    }
  }));
  if (!cancelled) candidatePreviewUrls.value = resolved;
}, { immediate: true });

const models = ref<NodeAiModel[]>([]);
const modelsLoading = ref(false);
const modelSelectionRef = computed({
  get: () => state.model,
  set: (val: string) => { state.model = val; },
});
const selectedModel = useNodeModelSelection(models, modelSelectionRef);
const modelGroups = computed(() => groupNodeModels(models.value));

const activeAuditItem = computed(() => report.value?.items[activeCandidateIndex.value] ?? report.value?.items[0]);
const titleBadge = computed(() => {
  if (!report.value?.items.length) return "";
  const passCount = report.value.items.filter(item => item.verdict === "pass").length;
  return `${passCount}/${report.value.items.length} 达标`;
});
const canRunAudit = computed(() =>
  !running.value &&
  !!selectedModel.value &&
  candidateImages.value.length > 0 &&
  (anchorImages.value.length > 0 || anchorNotes.value.length > 0 || candidateImages.value.length >= 2),
);

function verdictTag(verdict: "pass" | "warn" | "fail") {
  if (verdict === "pass") return "success";
  if (verdict === "warn") return "warning";
  return "danger";
}

function selectJudgeModel(key: string) {
  state.model = key;
  if (key) modelMemory.set(key);
}

function pickRecommendedJudge(targetModelId: string) {
  const found = models.value.find(item => item.modelId === targetModelId);
  if (found) {
    selectJudgeModel(getNodeModelKey(found));
  } else {
    ElMessage.info(`请先在「设置 → 账号与余额」连接 Kabuda AI 以启用 ${targetModelId}`);
  }
}

async function loadModels() {
  if (modelsLoading.value) return;
  modelsLoading.value = true;
  try {
    const loaded = await ai.getModels();
    models.value = loaded;
    if (!selectedModel.value && loaded.length) {
      const remembered = modelMemory.get();
      const preferredIds = ["gem-4-hydrogen", "gpt-6.3-astra", "gem-3.8-flash", "tt-6.2-sol", "gem-4-carbon"];
      const preferred = loaded.find(item => getNodeModelKey(item) === remembered)
        ?? preferredIds.map(pid => loaded.find(item => item.modelId === pid)).find(Boolean)
        ?? loaded[0];
      if (preferred) state.model = getNodeModelKey(preferred);
    }
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : "读取视觉推理模型失败";
  } finally {
    modelsLoading.value = false;
  }
}

function selectCandidate(idx: number) {
  if (idx < 0 || idx >= Math.max(candidateImages.value.length, report.value?.items.length ?? 0)) return;
  activeCandidateIndex.value = idx;
  state.activeCandidateIndex = idx;
  const targetImage = candidateImages.value[idx];
  if (targetImage) {
    outputs.value.image = { dataType: "IMAGE", value: targetImage };
  }
}

function cancelAudit() {
  activeController?.abort();
}

async function executeAudit() {
  if (!selectedModel.value) {
    await loadModels();
  }
  if (!selectedModel.value) {
    throw new Error("请先选择多模态视觉推理裁判模型（推荐 GEM 4 Hydrogen）");
  }
  activeController?.abort();
  const controller = new AbortController();
  activeController = controller;
  running.value = true;
  errorMessage.value = "";

  try {
    const { directory } = await files.getWorkspaceFiles().list();
    const auditResult = await runVisualConsistencyAudit({
      ai,
      model: selectedModel.value,
      directory,
      preset: state.preset,
      passThreshold: state.passThreshold,
      focus: state.focus,
      anchorImages: anchorImages.value,
      anchorNotes: anchorNotes.value,
      candidateImages: candidateImages.value,
      signal: controller.signal,
    });
    if (controller.signal.aborted) return auditResult;

    report.value = auditResult;
    state.report = auditResult;
    selectCandidate(auditResult.bestCandidateIndex);
    outputs.value.report = { dataType: "STRING", value: formatReportMarkdown(auditResult) };
    return auditResult;
  } catch (error) {
    if (!controller.signal.aborted) {
      errorMessage.value = error instanceof Error ? error.message : "一致性检查执行失败";
    }
    throw error;
  } finally {
    if (activeController === controller) {
      running.value = false;
      activeController = undefined;
    }
  }
}

function spawnRepairForTarget() {
  if (!report.value?.items.length) return;
  const current = report.value.items[activeCandidateIndex.value];
  if (current && current.verdict !== "pass") {
    void spawnRepairNode(activeCandidateIndex.value);
    return;
  }
  let worstIdx = 0;
  for (let i = 1; i < report.value.items.length; i++) {
    if (report.value.items[i]!.overallScore < report.value.items[worstIdx]!.overallScore) worstIdx = i;
  }
  void spawnRepairNode(worstIdx);
}

async function spawnRepairNode(candidateIdx: number) {
  const item = report.value?.items[candidateIdx];
  if (!item) throw new Error("请先运行一致性检查后再派生修复节点");
  const targetNodeType = "remote-imageGenerationNode";
  if (!flow.nodeTypes?.value?.[targetNodeType]) {
    throw new Error("未找到图片生成节点插件");
  }

  let resolvedMediaKey = "";
  try {
    const mediaModels: NodeMediaModel[] = await ai.getMediaModels();
    const imageModels = mediaModels.filter(m => m.type === "image");
    const matched = imageModels.find(m => m.modelId === item.recommendedImageModel)
      ?? imageModels.find(m => m.modelId === "banana-3")
      ?? imageModels.find(m => m.modelId === "gpt-image-2.6-sunburst-特价")
      ?? imageModels[0];
    if (matched) resolvedMediaKey = getNodeModelKey(matched);
  } catch {
    // 未加载媒体模型列表时留空由用户在生图节点选择
  }

  const anchorSources = inputs.getTargetSources(id, "anchor").filter(({ handle }) =>
    Array.isArray(handle.dataType) ? handle.dataType.includes("IMAGE") : handle.dataType === "IMAGE",
  );
  const candidateSources = inputs.getTargetSources(id, "candidate");
  const targetCandidateSource = candidateSources[candidateIdx];

  const newNodeId = crypto.randomUUID();
  const baseWidth = node.dimensions.width || 360;
  const x = node.computedPosition.x + baseWidth + 96;
  let y = node.computedPosition.y;
  for (const other of [...flow.getNodes.value].sort((a, b) => a.computedPosition.y - b.computedPosition.y)) {
    const pos = other.computedPosition;
    if (pos.x < x + 360 && pos.x + (other.dimensions.width || 320) > x && pos.y < y + 320 && pos.y + (other.dimensions.height || 300) > y) {
      y = pos.y + (other.dimensions.height || 300) + 44;
    }
  }

  const fixPrompt = item.fixPrompt.trim();
  await batchHistory(async () => {
    try {
      flow.addNodes({
        id: newNodeId,
        type: targetNodeType,
        position: { x, y },
        data: {
          label: `一致性修复 · #${item.index}`,
          model: resolvedMediaKey,
          size: item.recommendedImageModel === "doubao-seedream-5-5-261028" ? "2K" : "2K",
          ratio: "1:1",
          prompt: fixPrompt,
          promptModel: fixPrompt.split("\n").map(line => [{ type: "Write", text: line }]),
        },
      });
      const edgesToAdd = [];
      if (anchorSources.length) {
        for (const src of anchorSources) {
          edgesToAdd.push({
            id: crypto.randomUUID(),
            source: src.node.id,
            sourceHandle: src.handle.id,
            target: newNodeId,
            targetHandle: "in",
          });
        }
      } else if (candidateSources[0]) {
        edgesToAdd.push({
          id: crypto.randomUUID(),
          source: candidateSources[0].node.id,
          sourceHandle: candidateSources[0].handle.id,
          target: newNodeId,
          targetHandle: "in",
        });
      }
      if (targetCandidateSource && (!anchorSources.length ? candidateIdx !== 0 : true)) {
        edgesToAdd.push({
          id: crypto.randomUUID(),
          source: targetCandidateSource.node.id,
          sourceHandle: targetCandidateSource.handle.id,
          target: newNodeId,
          targetHandle: "in",
        });
      }
      if (edgesToAdd.length) flow.addEdges(edgesToAdd);
    } catch (error) {
      flow.removeNodes(newNodeId, true, false);
      throw error;
    }
    await nextTick();
  });

  reportVisible.value = false;
  ElMessage.success(`已派生修复节点「一致性修复 · #${item.index}」，已自动连入基准参考图与修复提示词`);
  return { nodeId: newNodeId, fixPrompt, recommendedImageModel: item.recommendedImageModel };
}

nodeTools.register({
  name: "runConsistencyCheck",
  description: "运行多图视觉一致性检查，返回五维一致性评分、偏差清单与针对性修复提示词。",
  parameters: z.strictObject({
    preset: z.enum(["character", "product", "styleSeries"]).optional().describe("检查场景：character（角色分镜）、product（电商商品）、styleSeries（系列画风）"),
    passThreshold: z.number().int().min(50).max(99).optional().describe("达标分数线，默认 85"),
    focus: z.string().max(800).optional().describe("可选的额外核查重点"),
  }),
  async execute(args) {
    if (args.preset) state.preset = args.preset;
    if (typeof args.passThreshold === "number") state.passThreshold = args.passThreshold;
    if (typeof args.focus === "string") state.focus = args.focus;
    return await executeAudit();
  },
});

nodeTools.register({
  name: "spawnRepairImageNode",
  description: "根据一致性检查结果，为指定序号（从 1 开始）的待检图片在画布上一键派生带基准参考连线与修复 Prompt 的图片生成节点。",
  parameters: z.strictObject({
    candidateNumber: z.number().int().min(1).max(8).default(1).describe("待检图片序号（从 1 开始）"),
  }),
  async execute(args) {
    return await spawnRepairNode(args.candidateNumber - 1);
  },
});

onMounted(() => {
  void loadModels();
  if (report.value) {
    outputs.value.report = { dataType: "STRING", value: formatReportMarkdown(report.value) };
    const chosen = candidateImages.value[activeCandidateIndex.value] ?? candidateImages.value[0];
    if (chosen) outputs.value.image = { dataType: "IMAGE", value: chosen };
  }
});

watch(candidateImages, list => {
  if (!list.length) return;
  const idx = Math.min(activeCandidateIndex.value, list.length - 1);
  if (!outputs.value.image && list[idx]) {
    outputs.value.image = { dataType: "IMAGE", value: list[idx]! };
  }
});

onScopeDispose(() => activeController?.abort());
</script>

<style lang="scss" scoped>
.consistencyBody {
  display: grid;
  gap: 10px;
  padding: 12px;

  .connectionBar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;

    .slotPill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 9px;
      border-radius: 999px;
      background: var(--el-fill-color-light);
      color: var(--el-text-color-secondary);
      font-size: 11px;
      font-weight: 500;

      &.active {
        background: var(--el-color-primary-light-9);
        color: var(--el-color-primary);
      }
    }
  }

  .thumbGrid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(72px, 1fr));
    gap: 8px;

    .thumbItem {
      position: relative;
      aspect-ratio: 1;
      padding: 0;
      overflow: hidden;
      border: 2px solid var(--el-border-color-lighter);
      border-radius: var(--ui-radius);
      background: var(--el-fill-color-light);
      cursor: pointer;

      img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
      }

      .thumbLoading {
        display: grid;
        place-items: center;
        height: 100%;
        font-size: 12px;
        color: var(--el-text-color-secondary);
      }

      .thumbIdx {
        position: absolute;
        top: 4px;
        left: 4px;
        padding: 1px 5px;
        border-radius: 4px;
        background: rgb(0 0 0 / 65%);
        color: #fff;
        font-size: 10px;
      }

      .thumbScore {
        position: absolute;
        right: 4px;
        bottom: 4px;
        padding: 1px 6px;
        border-radius: 4px;
        color: #fff;
        font-size: 11px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;

        &.pass { background: var(--el-color-success); }
        &.warn { background: var(--el-color-warning); }
        &.fail { background: var(--el-color-danger); }
      }

      &.selected {
        border-color: var(--el-color-primary);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--el-color-primary) 25%, transparent);
      }
    }
  }

  .emptyState {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 148px;
    padding: 16px;
    border: 1px dashed var(--el-border-color);
    border-radius: var(--ui-radius-large);
    color: var(--el-text-color-secondary);
    text-align: center;

    strong {
      color: var(--el-text-color-primary);
      font-size: 13px;
      font-weight: 600;
    }

    span {
      font-size: 11px;
      line-height: 1.5;
    }
  }

  .runningBanner {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 12px;
    border-radius: var(--ui-radius);
    background: var(--el-color-primary-light-9);
    color: var(--el-color-primary);
    font-size: 12px;
    font-weight: 500;

    .spinIcon {
      animation: pulseSpin 1.4s linear infinite;
    }
  }

  .resultCard {
    display: grid;
    gap: 8px;
    padding: 10px 12px;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: var(--ui-radius-large);
    background: var(--el-fill-color-extra-light);

    .resultHeader {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;

      .scoreHeadline {
        display: flex;
        align-items: baseline;
        gap: 5px;

        .bigScore {
          font-size: 24px;
          font-weight: 700;
          line-height: 1;
          font-variant-numeric: tabular-nums;

          &.pass { color: var(--el-color-success); }
          &.warn { color: var(--el-color-warning); }
          &.fail { color: var(--el-color-danger); }
        }

        .scoreUnit {
          font-size: 12px;
          color: var(--el-text-color-secondary);
        }
      }
    }

    .summaryLine {
      margin: 0;
      font-size: 12px;
      line-height: 1.5;
      color: var(--el-text-color-primary);
    }

    .miniDimensions {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 4px 10px;
      padding-top: 4px;
      border-top: 1px solid var(--el-border-color-extra-light);

      .miniDim {
        display: flex;
        justify-content: space-between;
        font-size: 11px;
        color: var(--el-text-color-secondary);

        b {
          color: var(--el-text-color-primary);
          font-variant-numeric: tabular-nums;
        }
      }
    }

    .compactIssues {
      margin: 2px 0 0;
      padding-left: 16px;
      color: var(--el-color-danger);
      font-size: 11px;
      line-height: 1.55;
    }
  }

  .errorNotice {
    margin: 0;
    padding: 8px 10px;
    border-radius: var(--ui-radius);
    background: var(--el-color-danger-light-9);
    color: var(--el-color-danger);
    font-size: 12px;
    line-height: 1.5;
  }
}

.controlCard {
  .presetRow {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 10px;

    .thresholdBox {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      color: var(--el-text-color-secondary);

      :deep(.el-input-number) { width: 92px; }
    }
  }

  .judgeQuickBar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-bottom: 10px;

    .quickTitle {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .judgeChip {
      padding: 3px 9px;
      border: 1px solid var(--el-border-color-light);
      border-radius: 999px;
      background: var(--el-fill-color-light);
      color: var(--el-text-color-regular);
      font: inherit;
      font-size: 11px;
      cursor: pointer;

      &:hover:not(:disabled) {
        border-color: var(--el-color-primary-light-5);
        color: var(--el-color-primary);
      }

      &.active {
        border-color: var(--el-color-primary);
        background: var(--el-color-primary-light-9);
        color: var(--el-color-primary);
        font-weight: 600;
      }
    }
  }

  .controlFooter {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-top: 10px;

    .modelSelect {
      flex: 1;
      min-width: 0;
    }

    .actionButtons {
      flex-shrink: 0;
    }
  }
}

@keyframes pulseSpin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
</style>
