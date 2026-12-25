<template>
  <nodeSkeleton
    v-bind="nodeProps"
    :titleDetail="resolution"
    :processing="task"
    :topVisible="node.selected && !task"
    topWidth="max-content"
    :downloadUrl="!exporting && outputFile ? previewUrl : ''"
    :downloadName="outputFile?.url.split(/[\\/]/).at(-1)"
    :mediaAspect="previewUrl ? videoAspect : 0"
    @pointerenter="hovered = $event.pointerType !== 'touch'"
    @pointerleave="hovered = false"
    @fullscreen="player?.enterFullscreen()">
    <template #topActions>
      <el-button :icon="IconReplace" text :disabled="!outputFile || uploading || exporting || actions?.processing || actions?.creatingAnalysis" title="换人换物：动作和运镜跟原片，只换你选的几样" @click.stop="actions?.openSwap()">换人换物</el-button>
      <el-button :icon="IconMovie" text :disabled="!outputFile || uploading || exporting || actions?.processing || actions?.creatingAnalysis" @click.stop="actions?.createRetake()">片段重拍</el-button>
      <el-button :icon="IconMusic" text :disabled="!outputFile || uploading || exporting || actions?.processing" @click.stop="actions?.open('extractAudio')">提取声音</el-button>
      <el-button :icon="IconLayersSubtract" text :disabled="!outputFile || uploading || exporting || actions?.processing" @click.stop="actions?.open('separate')">分离音视频</el-button>
      <el-button :icon="IconScissors" text :disabled="!outputFile || uploading || exporting || actions?.processing" @click.stop="actions?.open('trim')">截取片段</el-button>
      <el-button :icon="IconMovie" text :loading="actions?.creatingAnalysis" :disabled="!outputFile || uploading || exporting || actions?.processing || actions?.creatingAnalysis" @click.stop="actions?.createFrameAnalysis()">逐帧拉片</el-button>
      <el-button
        :icon="IconTransfer"
        :loading="uploading"
        :disabled="actions?.processing || exporting"
        text
        title="替换视频"
        aria-label="替换视频"
        @click.stop="toolMenu?.replaceSource('替换视频')">替换视频</el-button>
      <mediaToolMenu ref="toolMenu" :tools="actions?.tools ?? []" :source="outputFile" sourceKind="video" :importSource="setVideoFile" :disabled="uploading || exporting || actions?.processing || actions?.creatingAnalysis || player?.capturing" @select="actions?.openTool($event)" />
    </template>
    <template #topRightActions>
      <el-dropdown trigger="click" placement="bottom-end" :disabled="actions?.processing || !player?.ready || player?.capturing || uploading || exporting" @command="player?.captureFrame($event)">
        <el-button :icon="IconPhotoScan" :loading="player?.capturing" :disabled="actions?.processing || !player?.ready || player?.capturing || uploading || exporting" text title="截取视频帧" aria-label="截取视频帧" />
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="current" :icon="IconPhotoScan">截取当前帧</el-dropdown-item>
            <el-dropdown-item command="first" :icon="IconPlayerSkipBack">截取首帧</el-dropdown-item>
            <el-dropdown-item command="last" :icon="IconPlayerSkipForward">截取尾帧</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </template>
    <mediaNodePreview v-model:resolution="resolution" :src="exporting ? '' : previewUrl" class="videoContent nopan" :inert="!!task">
      <div v-if="exporting" class="exportLoading" role="status" aria-label="视频导出中">
        <el-progress type="circle" :percentage="exportProgress" :width="64" :strokeWidth="3" />
        <span>正在导出视频</span>
      </div>
      <videoPlayer
        v-else-if="previewUrl"
        ref="player"
        :src="previewUrl"
        :hoverPlaying="hovered && !task"
        @loadedmetadata="resizeVideo" />
      <input ref="fileInput" class="fileInput" type="file" accept="video/*" aria-label="选择视频" :disabled="uploading || exporting || actions?.processing" @change="uploadVideo" />
      <div v-if="!task && !exporting && !outputs.video" class="emptyActions">
        <el-button
          class="nodrag nopan"
          :icon="IconUpload"
          text
          :loading="uploading"
          title="上传视频"
          aria-label="上传视频"
          @dblclick.stop
          @click.stop="fileInput?.click()">上传</el-button>
        <el-button
          v-if="files.pickAsset"
          class="nodrag nopan"
          :icon="IconFolder"
          text
          :disabled="uploading"
          title="从素材库选择视频"
          aria-label="从素材库选择视频"
          @dblclick.stop
          @click.stop="selectAsset">从素材库选择</el-button>
      </div>
    </mediaNodePreview>
  </nodeSkeleton>
  <videoActions ref="actions" :file="outputFile" :src="previewUrl" :disabled="uploading || exporting" />
</template>

<script setup lang="ts">
import { computed, inject, nextTick, ref } from "vue";
import mediaNodePreview from "@toonflow/node-shared/mediaNodePreview";
import { IconVideo, IconUpload, IconFolder, IconTransfer, IconMusic, IconLayersSubtract, IconScissors, IconMovie, IconPhotoScan, IconReplace, IconPlayerSkipBack, IconPlayerSkipForward } from "@tabler/icons-vue";
import { ElButton, ElMessage, ElProgress, ElDropdown, ElDropdownMenu, ElDropdownItem } from "element-plus";
import { useVueFlow } from "@vue-flow/core";
import { getNodeModelKey, nodeSkeleton, nodeTools, useNode, z, type NodeHandle } from "@toonflow/nodes-scaffold/runtime";
import videoPlayer from "./components/videoPlayer.vue";
import videoActions from "./components/videoActions.vue";
import { getMediaMimeType } from "@toonflow/node-shared/mediaTypes";
import { useMediaToolResult } from "@toonflow/node-shared/mediaTools";
import mediaToolMenu from "@toonflow/node-shared/mediaToolMenu";
import { checkMotion, describeMotionReport } from "./motionReport";

defineOptions({
  inheritAttrs: false,
  icon: IconVideo,
  handles: [{ id: "video", type: "source", dataType: "VIDEO", label: "视频输出" }] satisfies NodeHandle[],
});
const { node, nodeProps, outputs, nodeEvent, files, updateNodeInternals } = useNode({
  label: "视频",
});
const { findNode } = useVueFlow();
const { task, preview } = useMediaToolResult(node.id, "video");
const getDirectory = inject<() => string>("workspaceDirectory", () => "");
const fileInput = ref<HTMLInputElement>();
const toolMenu = ref<InstanceType<typeof mediaToolMenu>>();
const uploading = ref(false);
const hovered = ref(false);
const player = ref<InstanceType<typeof videoPlayer>>();
const actions = ref<InstanceType<typeof videoActions>>();
const exportProgress = computed(() => (node.data as typeof node.data & { exportProgress?: number }).exportProgress);
const exporting = computed(() => typeof exportProgress.value === "number");
const videoAspect = ref(0);
const resolution = ref("");

const outputFile = computed(() => outputs.value.video?.dataType === "VIDEO" ? outputs.value.video.value : undefined);
const previewUrl = files.useFileUrl(
  () => outputFile.value ?? preview.value,
  (error) => showError(error, "视频读取失败")
);

nodeEvent.on("save", (reason) => {
  if (uploading.value) throw new Error("视频处理中，请完成后再切换或刷新节点");
  if (reason === "reload" && exporting.value) throw new Error("视频正在导出，请完成后再刷新节点");
});
nodeEvent.on("delete", () => {
  if (uploading.value) throw new Error("视频上传中，请稍后删除节点");
  uploading.value = true;
  return files.removeNodeFiles().finally(() => {
    uploading.value = false;
  });
});

nodeTools.register({
  name: "setVideo",
  description: "选择工作区内已有的视频文件作为此节点的输出，path 使用工作区相对路径",
  parameters: z.strictObject({
    path: z.string().min(1).max(4096),
    mimeType: z.string().regex(/^video\/[a-zA-Z0-9.+-]+$/),
  }),
  async execute({ path, mimeType }, { signal }) {
    signal?.throwIfAborted();
    if (task.value || uploading.value || exporting.value || actions.value?.processing) throw new Error("视频处理中，请稍后重试");
    uploading.value = true;
    try {
      const content = await files.getWorkspaceFiles().read(path);
      signal?.throwIfAborted();
      if (!content.byteLength || content.byteLength > 100 * 1024 * 1024) throw new Error("视频不能为空且不能超过 100 MB");
      outputs.value.video = { dataType: "VIDEO", value: { url: path, mimeType } };
      return outputs.value.video;
    } finally {
      uploading.value = false;
    }
  },
});

nodeTools.register({
  name: "runMotionCapture",
  description: "视频复刻 / 深度动作捕捉（本地免费，不消耗算力）：把本节点视频逐帧转成去掉原脸、服装和背景的动作引导视频（mp4，同帧率同时长，保留原音轨），结果自动生成新视频节点，可连到支持参考视频的 Seedance 视频生成节点驱动新角色。"
    + "tool：motionSegments=按镜头切成 3–8 秒片段（原片有切换或超过 10 秒时先做，每段单独动捕和生成）；motionDepth=深度动捕（Depth Anything V2 灰度深度，近白远黑，带防闪烁）；motionLineArt=线稿动捕（TEED 白线黑底轮廓）；motionSilhouette=剪影动捕（黑白人形遮罩）。"
    + "处理前自动体检原片，跳剪过密、没有动作或超过 30 秒时报错并说明改法。"
    + "后台运行并立即返回，用 node:getMotionCaptureStatus 查询进度与结果节点；本地模型（depthAnything / teed / rvmMobileNet）未安装时会为用户弹出安装窗口并报错，安装完成后重试。",
  parameters: z.strictObject({
    tool: z.enum(["motionSegments", "motionDepth", "motionLineArt", "motionSilhouette"]).describe("处理类型"),
    subject: z.enum(["guide", "person", "scene"]).optional()
      .describe("提取范围。guide=人物 + 与人物相接的产品 + 简化场景（motionDepth 默认，带货和换背景用它）；scene=完整场景（保留原片布景与运镜）；person=仅人物、背景纯黑（容易有抠像感；motionLineArt 默认，motionLineArt 不支持 guide）"),
    smoothing: z.enum(["low", "medium", "high"]).optional().describe("仅 motionDepth：防闪烁强度，默认 medium；快速舞蹈用 low，慢动作/固定镜头可用 high"),
    ignoreCheck: z.boolean().optional().describe("用户已知原片不适合仍要处理时传 true"),
  }),
  async execute({ tool, subject, smoothing, ignoreCheck }, { signal }) {
    signal?.throwIfAborted();
    if (uploading.value || exporting.value) throw new Error("视频处理中，请稍后重试");
    if (!actions.value) throw new Error("视频工具尚未就绪");
    if (tool === "motionLineArt" && subject === "guide") throw new Error("线稿动捕只支持 person 或 scene");
    const values = tool === "motionSegments" ? {} : {
      guard: ignoreCheck ? "continue" : "stop",
      ...(tool === "motionDepth" ? { subject: subject ?? "guide", smoothing: smoothing ?? "medium" } : tool === "motionLineArt" ? { subject: subject ?? "person" } : {}),
    };
    const job = await actions.value.startTool(tool, values);
    return { started: true, tool, values, label: job.label, next: "用 node:getMotionCaptureStatus 轮询；state=succeeded 时 results 内为新视频节点 ID 与文件路径" };
  },
});

nodeTools.register({
  name: "checkMotion",
  description: "动作参考体检（本地，约 1 秒，免费）：检查本节点视频是否适合动捕或作为动作参考。返回 level（pass/warn/fail）、跳变时间点 cuts、适合单独使用的片段 segments，以及每个问题的说明和改法。原片和动捕结果都可以查",
  parameters: z.strictObject({}),
  async execute(_args, { signal }) {
    if (!outputFile.value) throw new Error("请先为视频节点选择视频");
    const report = await checkMotion(getDirectory(), outputFile.value.url, signal);
    return { ...report, issues: describeMotionReport(report) };
  },
});

nodeTools.register({
  name: "createSwap",
  description: "换人换物 / 元素替换 / 动作迁移：原片直接当参考视频，动作、运镜、节奏跟原片一样，只把指定的人物、产品、衣服或场景换成用户的图。自动搭好视频生成节点、连线和提示词，不生成、不花钱。"
    + "适合 30 秒内、镜头切换少的短片；先用 node:checkMotion 看切换次数，快切片改用逐帧拉片节点的 node:buildRemake，换人又换景或多人群舞改用 node:runMotionCapture 的 motionDepth。"
    + "返回 nodeId（视频生成节点）、prompt、emptySlots（还没放图的图片节点）。模型由用户选择，未指定时先把支持参考视频的模型和价格告诉用户，再对 nodeId 调用 node:setConfig 和 node:generateVideo。",
  parameters: z.strictObject({
    replacements: z.array(z.strictObject({
      kind: z.enum(["person", "product", "clothes", "scene"]).describe("换哪一类"),
      what: z.string().max(60).optional().describe("原片里的哪一个，例如“手里的咖啡”“左边穿黑衣服的人”；画面里有多个同类时必须写清"),
      imageNodeId: z.string().optional().describe("提供替换图的节点 ID；不传则放一个空图片节点等用户上传。人物用三视图最稳"),
    })).min(1).max(9),
    note: z.string().max(500).optional().describe("补充要求"),
    providerId: z.string().optional(),
    modelId: z.string().optional().describe("用户已经选定的模型，和 providerId 一起传"),
  }),
  async execute({ replacements, note, providerId, modelId }, { signal }) {
    signal?.throwIfAborted();
    if (!actions.value) throw new Error("视频工具尚未就绪");
    if (!providerId !== !modelId) throw new Error("providerId 和 modelId 要一起传");
    const items = replacements.map(({ kind, what, imageNodeId }) => {
      if (!imageNodeId) return { kind, what };
      const outputs = findNode(imageNodeId)?.data.outputs ?? {};
      const handle = Object.keys(outputs).find(key => outputs[key]?.dataType === "IMAGE" && outputs[key]?.value);
      if (!handle) throw new Error(`节点 ${imageNodeId} 没有图片`);
      return { kind, what, source: { nodeId: imageNodeId, handle } };
    });
    return await actions.value.createSwap({ items, note, ...(providerId && modelId ? { model: getNodeModelKey({ providerId, modelId }) } : {}) });
  },
});

nodeTools.register({
  name: "getMotionCaptureStatus",
  description: "查询本节点最近一次 node:runMotionCapture 的状态（idle/running/succeeded/failed）、进度百分比、错误信息与生成的结果视频节点",
  parameters: z.strictObject({}),
  execute() {
    if (!actions.value) throw new Error("视频工具尚未就绪");
    return actions.value.getToolJob();
  },
});

async function resizeVideo(event: Event) {
  const video = event.currentTarget as HTMLVideoElement;
  if (!video.videoWidth || !video.videoHeight) return;
  videoAspect.value = video.videoWidth / video.videoHeight;
  await nextTick();
  updateNodeInternals();
}

function uploadVideo(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (file) void setVideoFile(file);
}

async function selectAsset() {
  const file = await files.pickAsset?.("video");
  if (file) await setVideoFile(file);
}

async function setVideoFile(file: File, canCommit?: () => boolean): Promise<string | void> {
  if (canCommit && !canCommit()) return;
  if (uploading.value || exporting.value || actions.value?.processing) return;
  const mimeType = getMediaMimeType(file);
  if (!mimeType.startsWith("video/")) return void ElMessage.error("请选择视频文件");
  if (!file.size || file.size > 100 * 1024 * 1024) return void ElMessage.error("视频不能为空且不能超过 100 MB");
  uploading.value = true;
  try {
    const url = await files.uploadFile(file);
    if (canCommit && !canCommit()) return;
    // ACT: 复制节点可能仍引用旧视频，替换输出不删除共享文件。
    outputs.value.video = { dataType: "VIDEO", value: { url, mimeType } };
    return url;
  } catch (error) {
    showError(error, "视频替换失败");
  } finally {
    uploading.value = false;
  }
}

function showError(error: unknown, fallback: string) {
  const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
  ElMessage.error(message || (error instanceof Error ? error.message : fallback));
}
</script>

<style scoped lang="scss">
.videoContent {
  &[inert] :deep(.playerControls) { visibility: hidden; }
  .nodeSkeleton.resized & {
    height: 100%;
    min-height: 0;
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
    --nodeMediaHeight: 100%;

    .exportLoading { max-height: 100%; box-sizing: border-box; overflow: auto; }
  }

  position: relative;
  display: grid;
  place-items: center;
  min-height: 144px;
  overflow: hidden;
  border-radius: var(--el-border-radius-base);

  .exportLoading {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    padding: 20px;
    color: var(--el-text-color-secondary);
  }

  .fileInput {
    display: none;
  }

  .emptyActions {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;

    .el-button { margin: 0; }
  }
}
</style>
