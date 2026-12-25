<template>
  <nodeSkeleton
    v-bind="nodeProps"
    :titleDetail="metadata.width && metadata.height ? `${metadata.width}x${metadata.height}` : ''"
    v-model:bottomVisible="node.selected"
    :topVisible="node.selected"
    topWidth="max-content"
    :bottomWidth="660"
    :style="{ width: `${nodeWidth}px` }">
    <template #top>
      <el-card class="mediaToolbar" shadow="never" :bodyStyle="{ padding: '6px', display: 'flex', alignItems: 'center' }">
        <el-button :icon="IconTransfer" text :disabled="busy || connected" @click="fileInput?.click()">替换视频</el-button>
        <el-button :icon="IconMaximize" text :disabled="!player?.ready" @click="player?.enterFullscreen()">全屏</el-button>
        <el-button :icon="IconFileText" text :disabled="!lastResultMatches" @click="openReport">查看结果</el-button>
      </el-card>
    </template>
    <div class="analysisContent">
      <div class="videoArea nodrag nopan nowheel" @pointerdown.stop @dblclick.stop>
        <videoPlayer v-if="previewUrl" ref="player" :src="previewUrl" label="视频" @loadedmetadata="readMetadata" />
        <el-button v-else class="uploadButton" text :loading="uploading" :disabled="busy || connected" @click="fileInput?.click()">
          <icon-upload :size="40" stroke="1.5" aria-hidden="true" />
          <span>{{ connected ? '等待上游视频' : '选择视频' }}</span>
        </el-button>
        <input ref="fileInput" class="fileInput" type="file" accept="video/*,.mkv,.mov,.avi,.m4v,.ts" aria-label="选择视频" :disabled="busy || connected" @change="uploadVideo" />
      </div>
      <el-button v-if="!previewUrl && !connected && files.pickAsset" class="assetButton nodrag nopan" :icon="IconFolder" text :disabled="busy" @dblclick.stop @click="selectAsset">从素材库选择</el-button>
      <div v-if="metadata.width" class="sourceInfo">
        <span>{{ formatDuration(metadata.duration) }}</span>
      </div>
      <p v-if="previewFailed" class="statusText">当前格式无法预览，仍可尝试本地处理</p>
      <div v-if="processing" class="progressArea" role="status" aria-live="polite">
        <el-progress :percentage="progress" :strokeWidth="4" :showText="false" />
        <p class="statusText">{{ cancelling ? '正在取消…' : progressLabel }} · {{ progress }}%</p>
      </div>
      <div v-else-if="lastResultMatches" class="resultSummary">
        <span>{{ lastResult!.scenes.length }} 个镜头<span v-if="lastResult!.audio"> · 原音轨</span></span>
      </div>
      <p v-if="errorMessage" class="errorMessage nodrag nopan nowheel" role="alert">{{ errorMessage }}</p>
      <p v-else-if="lastResultMatches && lastResult?.ai?.overviewError" class="warningMessage">镜头分析已保存，全片总结失败：{{ lastResult.ai.overviewError }}</p>
      <p v-else-if="lastResultMatches && lastResult?.warning" class="warningMessage">{{ lastResult.warning }}</p>
    </div>
    <template #bottom>
      <el-card class="promptCard nodrag nopan nowheel" shadow="never" :bodyStyle="{ padding: '14px 16px 12px' }" @pointerdown.stop @dblclick.stop>
        <div class="promptHeader">
          <div class="dimensionOptions">
            <el-checkbox v-model="settings.frames" :disabled="busy" title="每个镜头提取一张关键帧"><icon-photo :size="15" />关键帧</el-checkbox>
            <el-checkbox v-model="settings.clips" :disabled="busy" title="按镜头边界切割视频片段"><icon-movie :size="15" />视频片段</el-checkbox>
            <el-checkbox v-model="settings.audio" :disabled="busy" title="保留完整原声，包含人声、音乐和环境声"><icon-wave-sine :size="15" />原音轨</el-checkbox>
          </div>
          <el-popover placement="top-end" :width="300" trigger="click">
            <template #reference><el-button :icon="IconAdjustmentsHorizontal" text size="small">检测设置</el-button></template>
            <div class="settingsFields nodrag nopan nowheel" @pointerdown.stop @dblclick.stop>
              <label class="settingRow"><span>识别方式</span><el-select v-model="settings.method" :disabled="busy" aria-label="识别方式"><el-option value="auto" label="自动识别" /><el-option value="adaptive" label="普通镜头切换" /><el-option value="beat" label="卡点快剪" /><el-option value="content" label="固定数值" /></el-select></label>
              <label v-if="settings.method === 'adaptive' || settings.method === 'content'" class="settingRow"><span>画面变化幅度</span><el-input-number v-model="settings.threshold" :min="0.1" :max="255" :step="settings.method === 'adaptive' ? 0.1 : 1" controlsPosition="right" :disabled="busy" aria-label="画面变化幅度" /></label>
              <label v-if="settings.method !== 'auto'" class="settingRow"><span>最短镜头（秒）</span><el-input-number v-model="settings.minSceneSeconds" :min="0" :max="60" :step="0.1" controlsPosition="right" :disabled="busy" aria-label="最短镜头秒数" /></label>
              <p class="settingHint">{{ settings.method === 'auto' ? '自动区分普通视频和一拍一个姿势的卡点快剪。' : settings.method === 'beat' ? '同一布景里跳姿势也会拆开。' : '数值越小，越容易识别出镜头切换。' }}</p>
            </div>
          </el-popover>
        </div>
        <remakePanel v-if="remake.progress.value" v-model:sound="remakeSettings.sound" :progress="remake.progress.value" :options="mediaOptions" :models="remakeSettings.models" :selected="mediaSelected" :recommended="recommendedMedia"
          :running="remake.running.value" :failures="remake.failures.value" :disabled="busy" @selectModel="(stage, key) => remakeSettings.models[stage] = key" @loadModels="loadMediaModels" @generate="generateRemake" @stop="remake.stop()" @compose="composeRemake" />
        <template v-if="settings.aiEnabled">
          <promptInput v-model="focusModel" v-model:text="settings.focus" :references="[]" placeholder="填写分析重点，例如：镜头如何推动叙事、节奏如何变化…" />
          <div class="promptHint"><span>逐镜头观察，再归纳叙事、节奏与剪辑 · 模型需支持图片理解</span><span :class="{ overLimit: settings.focus.length > 2000 }">{{ settings.focus.length }}/2000</span></div>
        </template>
        <p v-else class="localHint">勾选想提取的素材，分析完成后会放到画布上。</p>
        <div class="promptFooter">
          <modelSelect v-if="settings.aiEnabled" :modelValue="selectedModel ? settings.aiModel : ''" :empty="!models.length" class="modelSelect" :loading="modelsLoading" :disabled="busy" filterable placeholder="选择语言模型" aria-label="选择语言模型" noDataText="请先在设置中添加模型" placement="top-start" @update:modelValue="settings.aiModel = $event" @visibleChange="(visible: boolean) => visible && loadModels()">
            <template v-if="!selectedModel" #prefix><icon-sparkles :size="17" /></template>
            <template #label="{ label }"><modelLabel :label="label" :providerId="selectedModel?.providerId" :modelId="selectedModel?.modelId" /></template>
            <el-option-group v-for="provider in modelGroups" :key="provider.id" :label="provider.label">
              <el-option v-for="item in provider.models" :key="item.modelId" :value="getNodeModelKey(item)" :label="item.label">
                <span class="modelOption"><modelLabel :label="item.label" :providerId="item.providerId" :modelId="item.modelId" /><el-tag v-if="item.modelId === recommendedVision" size="small">推荐</el-tag></span>
              </el-option>
            </el-option-group>
          </modelSelect>
          <span v-else class="localLabel"><icon-scissors :size="17" />本地分析</span>
          <div class="promptActions">
            <el-switch v-model="settings.aiEnabled" :disabled="busy" activeText="AI 辅助" aria-label="AI 辅助" />
            <el-button v-if="processing" :icon="IconPlayerStop" :disabled="cancelling" @click="cancel">{{ cancelling ? '正在取消' : '取消' }}</el-button>
            <template v-else>
              <el-button v-if="canRemake" :icon="IconRepeat" :disabled="busy || !!remake.running.value" @click="remakeVisible = true">换成我的</el-button>
              <el-button v-if="canRemake" :icon="IconPencil" :disabled="busy || !!remake.running.value" @click="openScript">改写脚本</el-button>
              <el-button v-if="settings.aiEnabled && lastResultMatches" :icon="IconSparkles" text :disabled="busy || !selectedModel || settings.focus.length > 2000" @click="runAi">{{ retryOverview ? '重试总结' : 'AI 分析' }}</el-button>
              <el-button class="sendButton" :icon="IconArrowUp" :disabled="busy || !source || !hasDimensions || (settings.aiEnabled && (!selectedModel || settings.focus.length > 2000))" @click="run">{{ lastResultMatches ? '重新分析' : '开始分析' }}</el-button>
            </template>
          </div>
        </div>
        <p v-if="settings.aiEnabled && modelError" class="errorMessage" role="alert">{{ modelError }}</p>
      </el-card>
    </template>
  </nodeSkeleton>
  <analysisReport v-if="lastResultMatches && lastResult" v-model="reportVisible" :result="lastResult" />
  <remakeDialog v-if="canRemake && lastResult" v-model="remakeVisible" :result="lastResult" :built="(remakeState?.shots ?? []).map(shot => shot.index)" :quote="quotePlan" @build="plan => buildRemake(plan).catch(error => { errorMessage = readError(error, '搭建复刻流程失败'); })" />
  <scriptDialog v-if="lastResultMatches && lastResult" v-model="scriptVisible" v-model:product="scriptState.product" v-model:spokenText="scriptState.spokenText" v-model:script="scriptState.script" :result="lastResult"
    :busy="processing" :transcribing="transcribing" :step="progressLabel" :error="scriptError" :models="models.map(item => ({ key: getNodeModelKey(item), label: item.label, recommended: item.modelId === recommendedVision }))" v-model:model="settings.aiModel" @write="writeScript()" @transcribe="transcribeSource" @clearSpoken="scriptState.spoken = undefined" @build="buildScript" />
</template>

<script setup lang="ts">
import { computed, inject, nextTick, onScopeDispose, reactive, ref, shallowRef, watch } from "vue";
import { IconMovie, IconPhoto, IconUpload, IconFolder, IconWaveSine, IconScissors, IconAdjustmentsHorizontal, IconSparkles, IconTransfer, IconMaximize, IconFileText, IconArrowUp, IconPlayerStop, IconRepeat, IconPencil } from "@tabler/icons-vue";
import { ElMessage, ElMessageBox, ElTag, ElSelect, ElOption, ElOptionGroup, ElButton, ElCard, ElCheckbox, ElPopover, ElInputNumber, ElSwitch, ElProgress } from "element-plus";
import {
  findNodeModel, getNodeModelIdentity, getNodeModelKey, isNodeOutput, nodeSkeleton, nodeTools, useNode, useNodeInputs, useNodeModelMemory, useNodeModelSelection, uploadNodeFile, z,
  type NodeHandle, type NodeMediaModel, type NodeMediaPriceRequest, type NodeMediaValue, type WorkspaceFiles, type NodeAiModel,
} from "@toonflow/nodes-scaffold/runtime";
import { analyzeVideo, type AnalysisMethod, type AnalysisResult } from "./videoAnalysis";
import { useResultNodes } from "./resultNodes";
import { analyzeSceneDescriptions } from "./aiAnalysis";
import analysisReport from "./analysisReport.vue";
import remakeDialog from "./remakeDialog.vue";
import remakePanel from "./remakePanel.vue";
import scriptDialog from "./scriptDialog.vue";
import { parseSubtitles, rewriteScript, scriptMarkdown, type RewrittenScript, type SpokenLine } from "./script";
import { remakeSlots, stillSeconds, useRemake, type RemakePlan, type RemakeStage, type RemakeState } from "./remake";
import videoPlayer from "@toonflow/node-video/videoPlayer";
import promptInput from "@toonflow/node-shared/promptInput";
import { groupNodeModels } from "@toonflow/node-shared/groupNodeModels";
import { fittingDuration, fittingResolution } from "@toonflow/node-shared/modelFit";
import { sumMediaPrices } from "@toonflow/node-shared/useMediaPrice";
import { runMediaModelJob } from "@toonflow/node-shared/mediaModelJob";
import { useNodeModel } from "@toonflow/nodes-scaffold/nodeModel";
import modelLabel from "@toonflow/node-shared/modelLabel";
import modelSelect from "@toonflow/node-shared/modelSelect";

defineOptions({
  inheritAttrs: false,
  icon: IconMovie,
  handles: [
    { id: "in", type: "target", dataType: "VIDEO", label: "视频素材" },
  ] satisfies NodeHandle[],
});

type AnalysisSettings = {
  method: AnalysisMethod;
  threshold: number;
  minSceneSeconds: number;
  frames: boolean;
  clips: boolean;
  audio: boolean;
  aiEnabled: boolean;
  aiModel: string;
  focus: string;
};
type PromptModel = NonNullable<InstanceType<typeof promptInput>["$props"]["modelValue"]>;
type RemakeSettings = { models: Record<RemakeStage, string>; sound: boolean };
type ScriptState = { product: string; spokenText: string; spoken?: SpokenLine[]; script?: RewrittenScript; manifest?: string };
type AnalysisState = AnalysisSettings & { source?: NodeMediaValue; lastResult?: AnalysisResult; resultSource?: string; remake?: RemakeState; remakeSettings?: RemakeSettings; script?: ScriptState };

const { id, node, nodeProps, ai, nodeEvent, files, updateNodeInternals } = useNode({ label: "逐帧拉片", onModelsChanged: () => void loadModels() });
const nodeData = node.data as typeof node.data & { frameAnalysis?: AnalysisState };
const saved = nodeData.frameAnalysis;
// 画面变化幅度与最短镜头只在手动选择识别方式时生效，切换方式时回到该方式的常用值。
const methodDefaults: Record<AnalysisMethod, { threshold: number; minSceneSeconds: number }> = {
  auto: { threshold: 3, minSceneSeconds: 0.6 }, adaptive: { threshold: 3, minSceneSeconds: 0.6 }, beat: { threshold: 3, minSceneSeconds: 0.25 }, content: { threshold: 27, minSceneSeconds: 0.6 },
};
const settings = reactive<AnalysisSettings>({
  method: saved?.method && Object.hasOwn(methodDefaults, saved.method) ? saved.method : "auto",
  threshold: typeof saved?.threshold === "number" && saved.threshold > 0 && saved.threshold <= 255 ? saved.threshold : saved?.method === "content" ? 27 : 3,
  minSceneSeconds: typeof saved?.minSceneSeconds === "number" && saved.minSceneSeconds >= 0 && saved.minSceneSeconds <= 60 ? saved.minSceneSeconds : 0.6,
  frames: typeof saved?.frames === "boolean" ? saved.frames : true,
  // 切视频片段要重新压缩整条视频，占去大部分时间；复刻只需要关键帧，默认不切。
  clips: typeof saved?.clips === "boolean" ? saved.clips : false,
  audio: typeof saved?.audio === "boolean" ? saved.audio : true,
  aiEnabled: typeof saved?.aiEnabled === "boolean" ? saved.aiEnabled : false,
  aiModel: typeof saved?.aiModel === "string" ? saved.aiModel : "",
  focus: typeof saved?.focus === "string" ? saved.focus : "",
});
const focusModel = ref<PromptModel>([[{ type: "Write", text: settings.focus }]]);
const uploadedSource = shallowRef<NodeMediaValue | undefined>(isNodeOutput({ dataType: "VIDEO", value: saved?.source }) ? saved?.source : undefined);
const lastResult = shallowRef<AnalysisResult | undefined>(saved?.lastResult && Array.isArray(saved.lastResult.scenes) ? saved.lastResult : undefined);
const resultSource = ref(typeof saved?.resultSource === "string" ? saved.resultSource : "");
const inputs = useNodeInputs();
const incoming = computed(() => inputs.getTargetValues(id, "in"));
const connected = computed(() => incoming.value.length > 0);
const source = computed<NodeMediaValue | undefined>(() => {
  if (!connected.value) return uploadedSource.value;
  const value = incoming.value[0];
  return value?.dataType === "VIDEO" && value.value && typeof value.value === "object" && "url" in value.value ? value.value as NodeMediaValue : undefined;
});
const player = ref<InstanceType<typeof videoPlayer>>();
let preview: HTMLVideoElement | undefined;
const fileInput = ref<HTMLInputElement>();
const previewFailed = ref(false);
const metadata = reactive({ duration: 0, width: 0, height: 0 });
const processing = ref(false);
const uploading = ref(false);
const cancelling = ref(false);
const progress = ref(0);
const progressLabel = ref("");
const errorMessage = ref("");
const previewUrl = files.useFileUrl(source, error => { previewFailed.value = true; errorMessage.value = readError(error, "视频读取失败"); });
const busy = computed(() => processing.value || uploading.value || !!player.value?.capturing);
const hasDimensions = computed(() => settings.frames || settings.clips || settings.audio);
const lastResultMatches = computed(() => !!lastResult.value && resultSource.value === source.value?.url);
const nodeWidth = computed(() => metadata.width && metadata.height ? 240 * metadata.width / metadata.height + 18 : 240);
const reportVisible = ref(false);
const models = ref<NodeAiModel[]>([]);
const modelsLoading = ref(false);
const modelError = ref("");
const selectedModel = useNodeModelSelection(models, computed({ get: () => settings.aiModel, set: value => { settings.aiModel = value; } }));
const modelGroups = computed(() => groupNodeModels(models.value));
const retryOverview = computed(() => !!lastResult.value?.ai?.overviewError
  && !!selectedModel.value && !!findNodeModel([selectedModel.value], lastResult.value.ai)
  && lastResult.value.ai.focus === settings.focus.trim());
const resultNodes = useResultNodes();
const getCanvas = inject<(() => { id: string } | undefined) | undefined>("canvas", undefined);
const getDirectory = inject<(() => string) | undefined>("workspaceDirectory", undefined);
const batchHistory = inject<(action: () => Promise<void>) => Promise<void>>("batchCanvasHistory", action => action());
const recommendedVision = "claude-sonnet-5";
const recommendedMedia: Record<RemakeStage, string> = { image: "banana-2.1", video: "minimax-hailuo-h3" };
const remakeState = shallowRef<RemakeState | undefined>(Array.isArray(saved?.remake?.shots) ? saved.remake : undefined);
const remakeSettings = reactive<RemakeSettings>({
  models: { image: saved?.remakeSettings?.models?.image ?? "", video: saved?.remakeSettings?.models?.video ?? "" }, sound: saved?.remakeSettings?.sound ?? true,
});
const remake = useRemake(() => remakeState.value, state => { remakeState.value = state; });
const remakeVisible = ref(false);
const scriptVisible = ref(false);
const scriptError = ref("");
const transcribing = ref(false);
const scriptState = reactive<ScriptState>({
  product: saved?.script?.product ?? "", spokenText: saved?.script?.spokenText ?? "", spoken: saved?.script?.spoken, script: saved?.script?.script, manifest: saved?.script?.manifest,
});
const localModels = useNodeModel();
const openModelInstaller = inject<((id: string) => Promise<boolean> | undefined) | undefined>("openModelInstaller", undefined);
const canRemake = computed(() => lastResultMatches.value && !processing.value && lastResult.value!.scenes.every(scene => !!scene.image));
const mediaModels = shallowRef<NodeMediaModel[]>([]);
const mediaOptions = computed(() => {
  // 推荐的排在最前，仍由用户自己选；出视频只列能用一张图起步的模型。
  const list = (stage: RemakeStage) => mediaModels.value.filter(model => model.type === stage && (stage === "image" || model.mode?.includes("singleImage")))
    .sort((left, right) => Number(right.modelId === recommendedMedia[stage]) - Number(left.modelId === recommendedMedia[stage]));
  return { image: list("image"), video: list("video") };
});
const mediaSelected = computed(() => ({ image: findNodeModel(mediaOptions.value.image, remakeSettings.models.image), video: findNodeModel(mediaOptions.value.video, remakeSettings.models.video) }));
const modelMemory = { image: useNodeModelMemory("image"), video: useNodeModelMemory("video") };
let controller: AbortController | undefined;
let job: Promise<void> | undefined;
let uploadJob: Promise<void> | undefined;
let disposed = false;

function persist() {
  nodeData.frameAnalysis = { ...settings, source: uploadedSource.value, lastResult: lastResult.value, resultSource: resultSource.value,
    remake: remakeState.value, remakeSettings: { models: { ...remakeSettings.models }, sound: remakeSettings.sound }, script: { ...scriptState } };
}
watch([settings, uploadedSource, lastResult, resultSource, remakeState, remakeSettings, scriptState], persist, { deep: true, flush: "sync", immediate: true });
watch(() => settings.method, method => { Object.assign(settings, methodDefaults[method]); });
watch(() => !!remakeState.value, active => { if (active) void loadMediaModels(); }, { immediate: true });
watch(() => settings.aiEnabled, enabled => {
  if (!enabled) return;
  if (!settings.frames && !settings.clips) settings.frames = true;
  void loadModels();
}, { immediate: true });
watch([() => source.value?.url, () => getCanvas?.()?.id, readDirectory], () => {
  cancel();
  preview?.pause();
  preview = undefined;
  reportVisible.value = false;
  metadata.duration = metadata.width = metadata.height = 0;
  previewFailed.value = false;
  errorMessage.value = "";
}, { flush: "sync" });
onScopeDispose(() => { disposed = true; cancel(); preview?.pause(); });

nodeEvent.on("canConnect", (connection, context) => inputs.getConnectionValues("in", connection, context).length <= 1);
nodeEvent.on("save", reason => {
  if (reason === "reload" && remake.running.value) throw new Error("正在批量生成，请等待完成或先停止再刷新节点");
  if (reason === "reload" && busy.value) throw new Error("正在分析镜头，请等待完成或取消后再刷新节点");
  if (uploading.value) throw new Error("视频上传中，请稍后切换画布或删除节点");
  if (player.value?.capturing) throw new Error("截图保存中，请稍后切换画布或删除节点");
});
// ACT: 结果文件由多个生成节点及撤销历史引用，删除本节点仅停止任务，保留已提交素材。
nodeEvent.on("delete", cancelAndWait);
nodeEvent.on("copy", () => ({ frameAnalysis: { ...settings, source: uploadedSource.value, lastResult: lastResult.value, resultSource: resultSource.value } }));

function readDirectory() {
  try { return getDirectory?.(); } catch { return undefined; }
}

function readError(error: unknown, fallback: string) {
  const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
  return message || (error instanceof Error ? error.message : fallback);
}

async function loadModels() {
  if (modelsLoading.value || disposed) return;
  modelsLoading.value = true;
  modelError.value = "";
  try {
    const available = await ai.getModels();
    if (!disposed) {
      // ACT: 模型由用户自己选，只标出推荐项；推荐的排在最前。
      models.value = [...available].sort((left, right) => Number(right.modelId === recommendedVision) - Number(left.modelId === recommendedVision));
    }
  } catch (error) {
    if (!disposed) modelError.value = readError(error, "模型列表加载失败");
  } finally {
    modelsLoading.value = false;
  }
}

function readMetadata(event: Event) {
  const video = event.currentTarget as HTMLVideoElement;
  preview = video;
  metadata.duration = Number.isFinite(video.duration) ? video.duration : 0;
  metadata.width = video.videoWidth;
  metadata.height = video.videoHeight;
  previewFailed.value = false;
}

function formatDuration(value: number) {
  const seconds = Math.max(0, Math.floor(value));
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function openReport() {
  reportVisible.value = true;
}

function uploadVideo(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (file) startImport(file);
}

async function selectAsset() {
  const file = await files.pickAsset?.("video");
  if (file) startImport(file);
}

function startImport(file: File) {
  if (busy.value || connected.value) return;
  if (!file.size) return void ElMessage.error("视频文件不能为空");
  if (!file.type.startsWith("video/") && !/\.(mp4|m4v|mov|mkv|webm|avi|ts)$/i.test(file.name)) return void ElMessage.error("请选择视频文件");
  uploadJob = importVideo(file);
}

async function importVideo(file: File) {
  uploading.value = true;
  errorMessage.value = "";
  const directory = readDirectory();
  const canvasId = getCanvas?.()?.id;
  let workspace: WorkspaceFiles | undefined;
  let path: string | undefined;
  let committed = false;
  try {
    workspace = files.getWorkspaceFiles();
    path = await uploadNodeFile(workspace, id, file);
    if (disposed || directory !== readDirectory() || canvasId !== getCanvas?.()?.id || connected.value) return;
    const extension = file.name.split(".").at(-1)?.toLowerCase();
    const types: Record<string, string> = { mp4: "video/mp4", m4v: "video/mp4", mov: "video/quicktime", mkv: "video/x-matroska", webm: "video/webm", avi: "video/x-msvideo", ts: "video/mp2t" };
    uploadedSource.value = { url: path, mimeType: file.type || types[extension ?? ""] || "video/mp4" };
    committed = true;
  } catch (error) {
    if (!disposed) errorMessage.value = readError(error, "视频导入失败");
  } finally {
    if (!committed && workspace && path) {
      try { await workspace.remove(path); } catch (error) { ElMessage.error(readError(error, "未完成的视频导入清理失败")); }
    }
    uploading.value = false;
    uploadJob = undefined;
  }
}

function cancel() {
  if (!controller) return;
  cancelling.value = true;
  controller.abort();
}

async function cancelAndWait() {
  cancel();
  await job;
  await uploadJob;
}

function run() {
  if (busy.value || disposed || !source.value || !hasDimensions.value) return;
  job = processVideo();
}

function runAi() {
  if (busy.value || disposed || !source.value || !lastResultMatches.value || !selectedModel.value) return;
  job = processAi();
}

async function enhanceResult(result: AnalysisResult, workspace: WorkspaceFiles, signal: AbortSignal, model: NodeAiModel, focus: string) {
  const { directory: workspaceDirectory } = await workspace.list();
  signal.throwIfAborted();
  const annotated = await analyzeSceneDescriptions({
    ai, model, workspace, workspaceDirectory, source: source.value!.url, result, focus, signal,
    onProgress: (value, label) => {
      if (signal.aborted) return;
      progress.value = Math.max(0, Math.min(99, Math.round(value)));
      progressLabel.value = label;
    },
  });
  let applied = false;
  try {
    signal.throwIfAborted();
    await batchHistory(async () => {
      signal.throwIfAborted();
      resultNodes.annotate(annotated, result.manifest);
      lastResult.value = annotated;
      persist();
      applied = true;
    });
  } finally {
    if (!applied) await workspace.remove(annotated.manifest);
  }
}

async function processAi() {
  const result = lastResult.value!;
  const model = selectedModel.value!;
  const focus = settings.focus;
  const current = controller = new AbortController();
  processing.value = true;
  cancelling.value = false;
  progress.value = 0;
  progressLabel.value = "准备 AI 辅助分析";
  errorMessage.value = "";
  try {
    const workspace = files.getWorkspaceFiles();
    await enhanceResult(result, workspace, current.signal, model, focus);
    progress.value = 100;
    if (lastResult.value?.ai?.overviewError) ElMessage.warning("镜头分析已保存，可重试全片总结");
    else ElMessage.success("AI 分析报告已生成");
  } catch (error) {
    if (!current.signal.aborted) errorMessage.value = `本地结果已保留；${readError(error, "AI 分析失败")}`;
  } finally {
    processing.value = false;
    cancelling.value = false;
    controller = undefined;
    await nextTick();
    updateNodeInternals();
  }
}

async function processVideo() {
  const video = source.value!;
  const options = { ...settings };
  const model = selectedModel.value;
  if (options.aiEnabled && (!model || (!options.frames && !options.clips))) {
    errorMessage.value = !model ? "请选择支持图片理解的模型" : "使用 AI 分析时，请勾选关键帧或视频片段";
    return;
  }
  if (options.aiEnabled && options.focus.trim().length > 2000) {
    errorMessage.value = "分析重点最多填写 2000 字";
    return;
  }
  if (!Number.isFinite(options.threshold) || options.threshold <= 0 || options.threshold > 255
    || !Number.isFinite(options.minSceneSeconds) || options.minSceneSeconds < 0 || options.minSceneSeconds > 60) {
    errorMessage.value = "请填写有效的画面变化幅度和最短镜头时长";
    return;
  }
  const current = controller = new AbortController();
  processing.value = true;
  cancelling.value = false;
  progress.value = 0;
  progressLabel.value = "准备本地分析";
  errorMessage.value = "";
  preview?.pause();
  const directory = `assets/${id}/analysis${crypto.randomUUID().replaceAll("-", "")}`;
  let workspace: WorkspaceFiles | undefined;
  let directoryCreated = false;
  let committed = false;
  let createdIds: string[] = [];
  const previousResult = lastResult.value;
  const previousSource = resultSource.value;
  try {
    resultNodes.verify(options);
    workspace = files.getWorkspaceFiles();
    for (const parent of ["assets", `assets/${id}`]) {
      await workspace.mkdir(parent).catch(error => { if (error?.response?.data?.data?.code !== "EEXIST") throw error; });
    }
    current.signal.throwIfAborted();
    await workspace.mkdir(directory);
    directoryCreated = true;
    const { directory: workspaceDirectory } = await workspace.list();
    const result = await analyzeVideo({
      workspace, workspaceDirectory, source: video.url, directory, ...options, signal: current.signal,
      onProgress: (value, label) => {
        if (current.signal.aborted) return;
        progress.value = Math.max(0, Math.min(99, Math.round(value)));
        progressLabel.value = label;
      },
    });
    current.signal.throwIfAborted();
    await batchHistory(async () => {
      current.signal.throwIfAborted();
      try {
        createdIds = resultNodes.create(result);
        lastResult.value = result;
        resultSource.value = video.url;
        persist();
        committed = true;
      } catch (error) {
        resultNodes.remove(createdIds);
        lastResult.value = previousResult;
        resultSource.value = previousSource;
        persist();
        throw error;
      }
    });
    metadata.duration = result.duration;
    metadata.width = result.width;
    metadata.height = result.height;
    if (options.aiEnabled && model) {
      progress.value = 0;
      progressLabel.value = "本地分镜已保存，开始 AI 分析";
      await enhanceResult(result, workspace, current.signal, model, options.focus);
    }
    progress.value = 100;
    if (lastResult.value?.ai?.overviewError) ElMessage.warning("镜头分析已保存，可重试全片总结");
    else ElMessage.success(`分析完成，已识别 ${result.scenes.length} 个镜头`);
  } catch (error) {
    if (!current.signal.aborted) errorMessage.value = `${committed ? "本地结果已保留；" : ""}${readError(error, "") || "分析镜头失败"}`;
  } finally {
    if (!committed && workspace && directoryCreated) {
      try { await workspace.remove(directory, true); }
      catch (error) {
        if ((error as { response?: { data?: { data?: { code?: string } } } })?.response?.data?.data?.code !== "ENOENT") {
          const cleanupError = readError(error, "临时文件清理失败");
          errorMessage.value = `${errorMessage.value ? `${errorMessage.value}；` : ""}${cleanupError}`;
        }
      }
    }
    processing.value = false;
    cancelling.value = false;
    controller = undefined;
    await nextTick();
    updateNodeInternals();
  }
}

async function loadMediaModels() {
  try {
    const available = await ai.getMediaModels();
    if (disposed) return;
    mediaModels.value = available;
    for (const stage of ["image", "video"] as const) remakeSettings.models[stage] ||= findNodeModel(mediaOptions.value[stage], modelMemory[stage].get()) ? modelMemory[stage].get() : "";
  } catch (error) {
    if (!disposed) errorMessage.value = readError(error, "模型列表加载失败");
  }
}

async function buildRemake(plan: RemakePlan) {
  const result = lastResult.value;
  if (!canRemake.value || !result) throw new Error("请先分析视频并保留关键帧");
  if (remake.running.value) throw new Error("正在批量生成，请等待完成或先停止");
  errorMessage.value = "";
  const keyframes = new Map(resultNodes.findKeyframes(result.manifest));
  let built: ReturnType<typeof remake.build> | undefined;
  await batchHistory(async () => { built = remake.build(result, plan, keyframes); });
  void loadMediaModels();
  return built!;
}

/** 按一次报价乘以数量估算总价；时长不同的视频分别估价。取不到报价时返回空，由界面说明以实际扣费为准。 */
async function quoteRemake(stage: RemakeStage, targets: { seconds: number }[], model: NodeMediaModel) {
  const directory = readDirectory();
  if (!model.supportsPrice || !directory || !targets.length) return;
  const counts = new Map<number, number>();
  for (const target of targets) {
    const duration = stage === "video" ? fittingDuration(model, target.seconds) ?? 0 : 0;
    counts.set(duration, (counts.get(duration) ?? 0) + 1);
  }
  const quotes = await Promise.all([...counts].map(async ([duration, count]) => {
    const base = { ...getNodeModelIdentity(model), directory, prompt: "估价", outputDirectory: `assets/${id}/${stage}Quote${duration}` };
    const request = (stage === "image" ? { ...base, mediaType: "image", size: model.imageSizes?.includes("2K") ? "2K" : model.imageSizes?.[0], ratio: model.imageRatios?.[0] }
      : { ...base, mediaType: "video", duration, mode: "singleImage", resolution: fittingResolution(model, duration), ratio: model.durationResolutionMap?.[0]?.ratio?.[0], generateAudio: false }) as NodeMediaPriceRequest;
    return { price: await ai.getMediaPrice(request), count };
  })).catch(() => undefined);
  return quotes && sumMediaPrices(quotes.flatMap(({ price, count }) => Array.from({ length: count }, () => price))) || undefined;
}
// 逐项相加会带出浮点尾数，展示到分。
const priceText = (price?: string) => price?.replace(/\d+\.\d{3,}/, value => String(Number(Number(value).toFixed(2))));

/** 搭建前比较两种做法的花费：按已选的模型算，还没选就按推荐模型算。 */
async function quotePlan(shots: { seconds: number; video: boolean }[]) {
  if (!mediaModels.value.length) await loadMediaModels();
  const pick = (stage: RemakeStage) => mediaSelected.value[stage] ?? mediaOptions.value[stage].find(model => model.modelId === recommendedMedia[stage]);
  const image = pick("image"), video = pick("video"), clips = shots.filter(shot => shot.video);
  if (!image || (clips.length && !video)) return {};
  const [images, videos] = await Promise.all([quoteRemake("image", shots, image), clips.length ? quoteRemake("video", clips, video!) : undefined]);
  if (images?.totalAmount === undefined || (clips.length && videos?.totalAmount === undefined)) return {};
  const total = Number((images.totalAmount + (videos?.totalAmount ?? 0)).toFixed(2));
  return { total: images.price.replace(/\d[\d,]*(?:\.\d+)?/, String(total)), basis: `按 ${image.modelId}${video ? ` 和 ${video.modelId}` : ""} 各生成一次估算，重抽另计。这一步只搭流程，不花钱。` };
}

function openScript() {
  // 换了视频或重新拆过镜头，旧脚本对不上。
  if (scriptState.manifest !== lastResult.value?.manifest && scriptState.script?.shots.length !== lastResult.value?.scenes.length) scriptState.script = undefined;
  scriptError.value = "";
  scriptVisible.value = true;
  if (!models.value.length) void loadModels();
}

/** 在节点的处理状态里跑一步，复用进度条、取消和防重入。 */
async function runStep(label: string, step: (signal: AbortSignal, workspace: WorkspaceFiles, workspaceDirectory: string) => Promise<void>) {
  if (busy.value || disposed) return;
  const current = controller = new AbortController();
  processing.value = true;
  cancelling.value = false;
  progress.value = 0;
  progressLabel.value = label;
  scriptError.value = "";
  const task = (async () => {
    try {
      const workspace = files.getWorkspaceFiles(), { directory } = await workspace.list();
      await step(current.signal, workspace, directory);
    } catch (error) {
      if (!current.signal.aborted) scriptError.value = readError(error, "处理失败");
    } finally {
      processing.value = false;
      cancelling.value = false;
      transcribing.value = false;
      controller = undefined;
    }
  })();
  job = task;
  await task;
}

/** 用离线模型识别原片台词，带时间，能对到每个镜头。模型没装时打开安装窗口，也可以直接粘贴。 */
async function transcribeSource() {
  const audio = lastResult.value?.audio;
  if (!audio || busy.value) return;
  const whisper = (await localModels.list().catch(() => [])).find(item => item.id === "whisper");
  if (!whisper?.canRun) {
    scriptError.value = "需要先安装「离线语音转字幕」模型，装好再点一次；也可以直接把台词粘贴进来。";
    void openModelInstaller?.("whisper");
    return;
  }
  transcribing.value = true;
  await runStep("识别台词", async (signal, workspace, directory) => {
    const folder = `assets/${crypto.randomUUID()}`, output = `${folder}/subtitles.srt`;
    await workspace.mkdir(folder);
    try {
      await runMediaModelJob("audio", { directory, source: audio, output, options: { operation: "transcribe", language: "auto" } }, signal, (completed, total) => { progress.value = Math.min(99, Math.round(completed / total * 100)); });
      const lines = parseSubtitles(new TextDecoder().decode(await workspace.read(output)));
      if (!lines.length) throw new Error("没有识别到台词，这条片子可能只有音乐");
      scriptState.spoken = lines;
      scriptState.spokenText = lines.map(line => line.text).join("\n");
    } finally { await workspace.remove(folder, true).catch(() => {}); }
  });
}

async function writeScript() {
  const model = selectedModel.value;
  if (!model || !lastResult.value) return;
  await runStep("写脚本", async (signal, workspace, directory) => {
    // 没做过逐镜头分析时先补上，脚本才知道每个镜头在拍什么。
    if (!lastResult.value!.scenes.every(scene => scene.annotation)) await enhanceResult(lastResult.value!, workspace, signal, model, settings.focus);
    progressLabel.value = "写脚本";
    const result = lastResult.value!;
    scriptState.script = await rewriteScript({ ai, model, workspaceDirectory: directory, result, product: scriptState.product, spoken: scriptState.spoken?.length ? scriptState.spoken : scriptState.spokenText, signal });
    scriptState.manifest = result.manifest;
  });
}

async function buildScript() {
  const result = lastResult.value, script = scriptState.script;
  if (!result || !script) return;
  try {
    await buildFromScript(script, ["person", "product", "scene"], result);
    scriptVisible.value = false;
    ElMessage.success("脚本和镜头流程已搭到画布");
  } catch (error) { scriptError.value = readError(error, "搭建失败"); }
}

async function buildFromScript(script: RewrittenScript, replace: RemakePlan["replace"], result: AnalysisResult) {
  const shots = script.shots.map(shot => ({ index: shot.index, video: true }));
  const built = await buildRemake({ replace, shots, script: script.shots.map(shot => ({ ...shot })) });
  remake.addScript(scriptMarkdown(script, result));
  // 原片口播说的是别人的产品，合成时默认不带。
  remakeSettings.sound = false;
  return built;
}

function remakeTargets(stage: RemakeStage, only?: number[]) {
  const model = mediaSelected.value[stage];
  if (!model) throw new Error(stage === "image" ? "请先选择出图模型" : "请先选择出视频模型");
  const targets = remake.pending(stage, only);
  if (!targets.length) throw new Error(stage === "video" ? "没有可以出视频的镜头，请先出图" : "所选镜头都已经出图");
  return { model, targets };
}

async function generateRemake(stage: RemakeStage, trial: boolean) {
  errorMessage.value = "";
  try {
    const { model, targets: all } = remakeTargets(stage), targets = trial ? all.slice(0, 1) : all;
    const price = priceText((await quoteRemake(stage, targets, model))?.price);
    const unit = stage === "image" ? "张图片" : "条视频";
    const accepted = await ElMessageBox.confirm(`用 ${model.label} 生成 ${targets.length} ${unit}。${price ? `预计 ${price}，以实际扣费为准。` : "暂时估不出价格，以实际扣费为准。"}`,
      trial ? "先试一个" : "全部生成", { confirmButtonText: "开始生成", cancelButtonText: "取消" }).then(() => true, () => false);
    if (!accepted || disposed) return;
    modelMemory[stage].set(remakeSettings.models[stage]);
    await startRemake(stage, targets, model);
  } catch (error) {
    if (!disposed) errorMessage.value = readError(error, "批量生成失败");
  }
}

async function startRemake(stage: RemakeStage, targets: ReturnType<typeof remake.pending>, model: NodeMediaModel) {
  const { width, height } = lastResult.value ?? { width: 9, height: 16 };
  const summary = await remake.generate(stage, targets, model, { width, height });
  if (disposed) return;
  if (summary.failed) ElMessage.warning(`完成 ${summary.done} 个，失败 ${summary.failed} 个${summary.stopped ? "，已停止提交后面的镜头" : ""}`);
  else ElMessage.success(`完成 ${summary.done} 个`);
}

async function composeRemake() {
  if (busy.value || disposed) return;
  const video = source.value, result = lastResult.value;
  if (!video || !result || !lastResultMatches.value) return void (errorMessage.value = "原视频已更换，请重新分析后再合成");
  const current = controller = new AbortController();
  processing.value = true;
  cancelling.value = false;
  progress.value = 0;
  progressLabel.value = "按原片节奏合成";
  errorMessage.value = "";
  const task = (async () => {
    try {
      const workspace = files.getWorkspaceFiles(), { directory: workspaceDirectory } = await workspace.list();
      const composed = await remake.compose(result, { source: video.url, workspaceDirectory, workspace, sound: remakeSettings.sound, signal: current.signal,
        onProgress: value => { progress.value = Math.max(0, Math.min(99, Math.round(value))); } });
      if (composed.missing) ElMessage.warning(`已合成，有 ${composed.missing} 个镜头还没出图，沿用了前一个画面`);
      else ElMessage.success("已按原片节奏合成");
      return composed;
    } catch (error) {
      if (!current.signal.aborted) errorMessage.value = readError(error, "合成失败");
    } finally {
      processing.value = false;
      cancelling.value = false;
      controller = undefined;
      await nextTick();
      updateNodeInternals();
    }
  })();
  job = task.then(() => {});
  return task;
}

function getStatus() {
  const result = lastResultMatches.value ? lastResult.value : undefined;
  return {
    state: processing.value ? "running" : errorMessage.value ? "failed" : result ? "succeeded" : "idle",
    ...(processing.value ? { progress: progress.value, step: progressLabel.value } : {}), ...(errorMessage.value ? { error: errorMessage.value } : {}),
    ...(result ? { beat: result.beat, scenes: result.scenes.map(scene => ({ index: scene.index, start: Number(scene.start.toFixed(3)), end: Number(scene.end.toFixed(3)), image: scene.image, ...scene.annotation })) } : {}),
    ...(remakeState.value ? { remake: { ...remake.progress.value, generating: remake.running.value ?? null, failures: remake.failures.value, shots: remakeState.value.shots } } : {}),
  };
}

nodeTools.register({
  name: "analyze",
  description: "逐帧拉片（本地免费，约几秒）：拆出每个镜头的关键帧和原音轨，生成素材节点。后台运行并立即返回，用 node:getStatus 查询。视频由输入连线提供。method：auto=自动识别（默认），adaptive=普通镜头切换，beat=卡点快剪（同一布景里跳姿势也拆开）",
  parameters: z.strictObject({ method: z.enum(["auto", "adaptive", "beat"]).optional(), clips: z.boolean().optional().describe("同时切出每个镜头的视频片段，较慢，默认不切") }),
  async execute({ method, clips }) {
    if (busy.value || remake.running.value) throw new Error("节点正在处理，请稍后重试");
    if (!source.value) throw new Error("请先连接视频");
    settings.method = method ?? "auto";
    await nextTick();
    Object.assign(settings, { frames: true, audio: true, clips: clips ?? false, aiEnabled: false });
    run();
    return { started: true, next: "用 node:getStatus 轮询；state=succeeded 时 scenes 为镜头清单" };
  },
});

nodeTools.register({
  name: "getStatus",
  description: "查询拉片与复刻状态：进度、错误、镜头清单，以及复刻的出图、出视频进度（remake.images / remake.videos）、待放图的入口 emptySlots 与失败原因",
  parameters: z.strictObject({}),
  execute: getStatus,
});

nodeTools.register({
  name: "buildRemake",
  description: "把拆好的镜头搭成“出图→出视频”流程，只搭节点不生成、不花钱。两种用法：① 拉帧复刻（不传 script）：照着原片每个镜头的构图和姿势，换成用户的人物、产品、场景，适合卡点、变装、画面取胜的片；"
    + "② 套结构（传 script）：保留原片的卖货顺序和节奏，画面与动作按你为用户产品新写的脚本，适合口播、种草、痛点片，须覆盖所选全部镜头，不照抄原片台词，不编造用户没提供的功效、数据、价格。"
    + "replace 会各生成一个空图片节点，用 node:setImage 放入用户的图。片里有几套穿搭或几款产品时分几次调用，每次用 shots 只选同一套的镜头。"
    + `motion：all=每个镜头都出视频（默认，动作最自然）；saving=短于 ${stillSeconds} 秒的只出图、合成时加轻微缩放，更省钱。两种花费差别较大，先告诉用户再选`,
  parameters: z.strictObject({
    replace: z.array(z.enum(remakeSlots)).min(1),
    shots: z.array(z.number().int().positive()).min(1).optional().describe("只搭这些镜头编号，默认全部"),
    motion: z.enum(["all", "saving"]).optional(),
    script: z.array(z.strictObject({ index: z.number().int().positive(), role: z.string().max(20).optional().describe("作用：钩子、痛点、演示、证明、卖点、行动等"),
      picture: z.string().min(1).max(400), action: z.string().max(200).optional(), line: z.string().max(300).optional().describe("口播或字幕") })).min(1).optional(),
  }),
  async execute({ replace, shots, motion, script }) {
    const result = lastResult.value;
    if (!result) throw new Error("请先用 node:analyze 分析视频");
    const scenes = result.scenes.filter(scene => !shots || shots.includes(scene.index));
    const written = script?.map(shot => ({ role: "", action: "", line: "", ...shot }));
    const { slots, shots: built } = await buildRemake({ replace, script: written, shots: scenes.map(scene => ({ index: scene.index, video: motion !== "saving" || scene.end - scene.start >= stillSeconds })) });
    if (written) {
      remake.addScript(scriptMarkdown({ formula: "", caption: "", shots: written }, result));
      remakeSettings.sound = false;
    }
    return { slots, shots: built, next: "向 slots 中的图片节点放入用户的图，再用 node:generateRemake 出图" };
  },
});

nodeTools.register({
  name: "generateRemake",
  description: "批量生成复刻镜头，会产生费用。先不带 confirmed 调用取得数量与预估价，把价格告诉用户并得到同意后，再带 confirmed: true 调用；模型须由用户选定。建议先用 only 试一个镜头。stage：image=出图，video=出视频（需先出图）。后台运行，用 node:getStatus 查询",
  parameters: z.strictObject({
    stage: z.enum(["image", "video"]), providerId: z.string().min(1), modelId: z.string().min(1),
    only: z.array(z.number().int().positive()).min(1).optional(), confirmed: z.boolean().optional(),
  }),
  async execute({ stage, providerId, modelId, only, confirmed }) {
    if (remake.running.value) throw new Error("正在批量生成，请等待完成");
    await loadMediaModels();
    const choice = findNodeModel(mediaOptions.value[stage], { providerId, modelId });
    if (!choice) throw new Error(`没有这个可用模型，可选：${mediaOptions.value[stage].map(item => `${item.providerId}/${item.modelId}`).join("、")}`);
    remakeSettings.models[stage] = getNodeModelKey(choice);
    const { model, targets } = remakeTargets(stage, only);
    const estimate = priceText((await quoteRemake(stage, targets, model))?.price) ?? "无法预估，以实际扣费为准";
    const shots = targets.map(target => target.index);
    if (!confirmed) return { started: false, shots, estimate, next: "把数量和预估价告诉用户，同意后带 confirmed: true 再次调用" };
    errorMessage.value = "";
    void startRemake(stage, targets, model).catch(error => { errorMessage.value = readError(error, "批量生成失败"); });
    return { started: true, shots, estimate };
  },
});

nodeTools.register({
  name: "composeRemake",
  description: "按原片每个镜头的起止时间合成复刻成片（本地免费），生成新的视频节点；有视频用视频，没有就用图片。sound 控制是否配上原片声音，原片音乐可能有版权，须提醒用户。后台运行，用 node:getStatus 查询",
  parameters: z.strictObject({ sound: z.boolean().optional() }),
  execute({ sound }) {
    if (busy.value) throw new Error("节点正在处理，请稍后重试");
    if (!remake.progress.value?.images.done) throw new Error("还没有任何镜头出图");
    if (sound !== undefined) remakeSettings.sound = sound;
    void composeRemake();
    return { started: true };
  },
});
</script>

<style scoped lang="scss">
.analysisContent {
  .nodeSkeleton.resized & {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;

    .videoArea {
      display: grid;
      flex: 1;
      min-height: 80px;
      grid-template: minmax(0, 1fr) / minmax(0, 1fr);
      --nodeMediaHeight: 100%;

      .uploadButton { height: 100%; }
    }

    > :not(.videoArea) { flex-shrink: 0; }
  }

  .videoArea {
    min-height: 144px;
    border-radius: var(--el-border-radius-base);
    overflow: hidden;
    .uploadButton {
      width: 100%; height: 144px; padding: 0; color: var(--el-text-color-secondary);
      :deep(> span) { display: flex; flex-direction: column; gap: 10px; }
    }
    .fileInput { display: none; }
  }
  .assetButton { width: 100%; margin: 4px 0 0; }
  .sourceInfo, .resultSummary { display: flex; align-items: center; justify-content: space-between; gap: 8px; color: var(--el-text-color-secondary); font-size: 11px; }
  .sourceInfo { padding: 8px 2px 2px; }
  .resultSummary { flex-wrap: wrap; padding: 4px 0 0; }
  .progressArea { padding: 10px 2px 0; }
  .statusText { margin: 6px 0 2px; color: var(--el-text-color-secondary); font-size: 11px; line-height: 1.5; }
  .warningMessage { margin: 6px 0 2px; color: var(--el-color-warning); font-size: 12px; line-height: 1.6; }
}
.promptCard {
  .promptHeader {
    display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 6px;
    .dimensionOptions {
      display: flex; align-items: center; gap: 20px;
      .el-checkbox { margin-right: 0; }
      :deep(.el-checkbox__label) { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; }
    }
  }
  .promptHint { display: flex; align-items: center; justify-content: space-between; gap: 12px; color: var(--el-text-color-placeholder); font-size: 11px; line-height: 1.6; margin: 6px 0 10px; }
  .overLimit { color: var(--el-color-danger); }
  .localHint { margin: 12px 0 18px; color: var(--el-text-color-secondary); font-size: 12px; }
  .promptFooter {
    display: flex; align-items: center; justify-content: space-between; gap: 16px;
    .modelSelect { width: 190px; min-width: 0; flex-shrink: 0;
      :deep(.el-select__wrapper) { gap: 6px; padding: 0; box-shadow: none; background: transparent; }
    }
    .localLabel { display: inline-flex; align-items: center; gap: 6px; color: var(--el-text-color-secondary); font-size: 12px; }
    .promptActions {
      display: flex; align-items: center; gap: 12px;
      .el-button { margin: 0; }
      .sendButton {
        height: 32px; padding: 0 12px;
        --el-button-bg-color: var(--el-text-color-primary);
        --el-button-border-color: transparent;
        --el-button-text-color: var(--el-bg-color);
        --el-button-hover-bg-color: var(--el-text-color-regular);
        --el-button-hover-border-color: transparent;
        --el-button-hover-text-color: var(--el-bg-color);
      }
    }
  }
}
.modelOption { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.settingsFields {
  display: grid; gap: 12px; padding: 4px;
  .settingRow { display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 12px;
    .el-select, .el-input-number { width: 154px; }
  }
  .settingHint { margin: 0; color: var(--el-text-color-secondary); font-size: 12px; line-height: 1.6; }
}
.errorMessage { margin: 8px 0 2px; color: var(--el-color-danger); overflow-wrap: anywhere; font-size: 12px; line-height: 1.6; }
</style>
