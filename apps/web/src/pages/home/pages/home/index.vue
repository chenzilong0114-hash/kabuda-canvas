<template>
  <div class="homePanel">
    <section class="creationPanel" aria-label="创建项目">
      <div class="brand">
        <el-image class="brandLogo" :src="logoUrl" fit="contain" alt="Kabuda AI" />
        <div class="brandTitles">
          <h1>Kabuda 视觉与视频无限画布</h1>
          <p class="brandSubtitle">21 款全明星在线视频（含即梦 2.6 / 2.6 Flash）× 8 款旗舰生图 × 4 款音频音乐 × 19 款多模态推理（共 52 款 · DeepSeek V4 官方 5 折）· 人民币明码实结</p>
        </div>
      </div>
      <div class="promptArea">
        <el-card class="promptCard" :class="{ draggingAttachments }" shadow="never" @dragenter.capture="dragEnterAttachments" @dragover.capture="dragOverAttachments" @dragleave.capture="dragLeaveAttachments" @drop.capture="dropAttachments">
          <div v-if="draggingAttachments" class="attachmentDropOverlay" role="status" aria-live="polite">
            <icon-paperclip :size="20" aria-hidden="true" />
            <strong>松开添加基准参考图</strong>
            <span>角色三视图、商品原图、画风锚点或说明文档</span>
          </div>
          <input ref="attachmentInput" type="file" :accept="attachmentAccept" multiple hidden :disabled="disabled" @change="selectAttachments" />
          <attachmentList v-if="promptAttachments.length" class="promptAttachments" :attachments="promptAttachments" removable restorable :disabled="disabled" @remove="promptAttachments.splice($event, 1)" @restore="restoreAttachment" />
          <el-input ref="promptInput" v-model="prompt" type="textarea" :autosize="{ minRows: 3, maxRows: 8 }" resize="none" :disabled="disabled" :placeholder="promptPlaceholder" aria-label="创作描述" @paste.capture="pasteAttachments" />
          <template #footer>
            <div class="composerFooter">
              <div class="composerTools">
                <el-button class="attachmentButton" text circle :icon="IconPaperclip" :disabled="disabled" aria-label="添加参考图" title="添加参考图" @click="attachmentInput?.click()" />
                <workspacePicker ref="promptWorkspacePicker" v-model="workspaceDirectory" :disabled="disabled" />
              </div>
              <div class="sendActions">
                <modelPopover v-model="selectedModel" v-model:reasoningEffort="reasoningEffort" class="modelSelect" :disabled="disabled" />
                <el-button class="sendButton" type="primary" :circle="!!workspaceDirectory" :icon="workspaceDirectory ? IconArrowUp : IconFolder" :loading="loading" :disabled="disabled || (!!workspaceDirectory && pendingPastes > 0)" :aria-label="workspaceDirectory ? '发送' : '选择工作目录'" @click="workspaceDirectory ? submit() : promptWorkspacePicker?.chooseDirectory()">
                  <template v-if="!workspaceDirectory" #default>选择工作目录</template>
                </el-button>
              </div>
            </div>
          </template>
        </el-card>
        <div class="quickTemplates" aria-label="专业做图快捷工作流">
          <button v-for="preset in quickPresets" :key="preset.title" class="presetChip" type="button" :disabled="disabled" @click="applyPreset(preset.prompt)">
            <strong>{{ preset.title }}</strong>
            <span>{{ preset.badge }}</span>
          </button>
        </div>
        <p v-if="!workspaceDirectory" class="workspaceHint" role="status">请先选择一个空文件夹作为画布工作目录，原图、生成大图与一致性检查报告将保存在本地。</p>
      </div>
    </section>

    <section class="previewSection" aria-labelledby="homeProjectsTitle">
      <div class="sectionHeader">
        <h2 id="homeProjectsTitle">画布项目</h2>
        <button class="moreButton" type="button" @click="emit('showSection', 'projects')">全部项目<icon-chevron-right :size="16" aria-hidden="true" /></button>
      </div>
      <div class="previewGrid">
        <projectLaunchCard :disabled="disabled" :loading="loading" @create="emit('create')" />
        <projectCard v-for="project in recentProjects" :key="project.directory" :project="project" :disabled="disabled" @select="emit('open', project)" />
      </div>
    </section>

    <section class="matrixSection" aria-labelledby="kabudaMatrixTitle">
      <div class="sectionHeader">
        <h2 id="kabudaMatrixTitle">精选御三家与全明星视频/生图阵容（人民币明码实结 · 直省 50%–97%）</h2>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <a class="studioLink" href="https://wzyp.cn/shop/VU18KPD5" target="_blank" rel="noopener noreferrer">购买充值卡<icon-chevron-right :size="15" aria-hidden="true" /></a>
          <a class="studioLink" href="https://czl88api.top/" target="_blank" rel="noopener noreferrer">算力控制台<icon-chevron-right :size="15" aria-hidden="true" /></a>
        </div>
      </div>
      <div class="matrixGrid">
        <article v-for="card in modelCards" :key="card.id" class="matrixCard">
          <div class="cardTop">
            <span class="roleBadge">{{ card.role }}</span>
            <span class="priceBadge">{{ card.price }}</span>
          </div>
          <h3>{{ card.name }}</h3>
          <code>{{ card.id }}</code>
          <p>{{ card.desc }}</p>
        </article>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { locale, translate } from "@toonflow/i18n/vue";
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { ElMessage, type InputInstance } from "element-plus";
import { getReadableFileMimeType, readableFileAccept } from "@toonflow/server/documentFormats";
import { getMediaMimeType } from "@toonflow/node-shared/mediaTypes";
import { IconArrowUp, IconChevronRight, IconFolder, IconPaperclip } from "@tabler/icons-vue";
import modelPopover from "@/components/modelPopover.vue";
import attachmentList from "@/components/agent/attachmentList.vue";
import { createPastedTextFile, readTextAttachment } from "@/components/agent/textAttachments";
import type { AgentAttachment } from "@/components/agent/types";
import logoUrl from "@toonflow/assets/logo.svg";
import { useWorkspaceStore, type Project } from "@/stores/workspace";
import { getClipboardFiles } from "@/lib/clipboard";
import workspacePicker from "@/pages/home/workspacePicker.vue";
import projectCard from "../projects/projectCard.vue";
import projectLaunchCard from "../projects/projectLaunchCard.vue";

const props = defineProps<{ disabled: boolean; loading: boolean }>();
const emit = defineEmits<{
  create: [request?: { directory: string; prompt: string; attachments: AgentAttachment[]; model: string; reasoningEffort: string }];
  open: [project: Project];
  showSection: [section: string];
}>();
const workspaceStore = useWorkspaceStore();
const pageLifetime = new AbortController();
const recentProjects = computed(() => [...workspaceStore.projectList].sort((left, right) => right.lastOpenedAt - left.lastOpenedAt).slice(0, 3));
const promptWorkspacePicker = ref<InstanceType<typeof workspacePicker>>();
const workspaceDirectory = ref(workspaceStore.project?.directory ?? "");
const selectedModel = ref("");
const reasoningEffort = ref("");
const prompt = ref("");
const promptInput = ref<InputInstance>();
const promptAttachments = ref<AgentAttachment[]>([]);
const pendingPastes = ref(0);
const attachmentInput = ref<HTMLInputElement>();
const attachmentAccept = `image/*,video/*,${readableFileAccept}`;
const draggingAttachments = ref(false);
let attachmentDragDepth = 0;

const quickPresets = [
  {
    title: "角色定妆 + 一键转电影级有声视频",
    badge: "Seedance 2.6 · Muse 60s",
    prompt: "请在画布上搭建完整的「角色定妆 -> 一致性质检 -> 动态有声视频」工作流：先用 banana-3 生成角色定妆基准图与分镜首帧，通过「一致性检查」节点核验无误后，连接到「视频生成」节点（使用 jimeng-seedance-2.6-pro 或 muse-video）直出有声电影分镜视频。",
  },
  {
    title: "角色三视图 + 连续多场景一致套图",
    badge: "banana-3 · 14图锁脸",
    prompt: "请在画布上创建一套角色一致性套图工作流：先生成1张角色三视图定妆基准锚点图（使用 banana-3），再派生4个不同场景与角度的镜头生图节点，并连接「一致性检查」节点核对五官与服装一致性。",
  },
  {
    title: "电商商品精修换景 + Logo零变形核验",
    badge: "GPT Image 2.6 · ¥0.09/张",
    prompt: "请在画布上搭建电商商品换景精修工作流：以商品原图为基准锚点，使用 gpt-image-2.6-sunburst-特价 生成3张不同高级光影棚拍场景图（4K），并连接「一致性检查」节点严格审查商品结构与Logo文字零变形。",
  },
  {
    title: "御三家多模型抽卡 + 视觉裁判打分",
    badge: "Gemini 4 裁判",
    prompt: "请在画布上同时创建 banana-3、gpt-image-2.6-sunburst-特价、tt-image-2.6、doubao-seedream-5-5-261028 四个生图节点跑同一视觉主题，并汇总连接到「一致性检查」节点（使用 gem-4-hydrogen）进行五维视觉对比评分。",
  },
];

const modelCards = [
  {
    id: "jimeng-seedance-2.6-pro / muse-video",
    name: "26 款全明星在线视频",
    role: "即梦 2.6 双策略 · Muse 60s 含视频参考",
    price: "¥0.10/秒起",
    desc: "即梦 2.6 Pro (720P ¥9 / 1080P ¥12 含10视)、2.6 Flash (480P ¥3 含5视 / ¥0.20/s)、Muse 60s (¥0.12/s 含10视)、万相 45s、海螺 H3 (12档) 全接入且支持云端热更新。",
  },
  {
    id: "banana-3",
    name: "Google 纳米香蕉 3（8K）",
    role: "角色/画风锁脸旗舰",
    price: "¥0.27/张",
    desc: "支持 1K–8K 输出、14 种画幅与最多 14 张参考图，多角色锁脸与服装纹理连续性天花板。",
  },
  {
    id: "gpt-image-2.6-sunburst-特价",
    name: "OpenAI GPT Image 2.6",
    role: "4K 同价省 92%",
    price: "¥0.09/张",
    desc: "1K/2K/4K 全档位同价仅 ¥0.09/张（比官方 4K 立省 92%–97%），擅长多图融合编辑与商业精修。",
  },
  {
    id: "deepseek-v4.1-flash / claude-opus-5-5",
    name: "19 款多模态推理与裁判",
    role: "DeepSeek 全系 5 折 · 御三家最新",
    price: "¥0.45/M起",
    desc: "DeepSeek V4 全系官方 5 折 · 24h 通价（Flash ¥1/¥4 · Pro ¥4.5/¥13.5），同步 GPT-6.3 / Claude 5.5 / Gemini 4 / Coze 2.2 全模态。",
  },
];

const placeholderPhrases = [
  "拖入基准设定图，开启专业级视觉与视频创作流…",
  "用即梦 Seedance 2.6 / 2.6 Flash（30s 仅 ¥6）或万相 40s（¥5）一键出有声大片…",
  "使用 Google 纳米香蕉 3 生成 8K 角色三视图与连续场景套图（¥0.27/张）…",
  "用 OpenAI GPT Image 2.6 4K 精准改图（仅 ¥0.09/张，比官方省 92%）…",
  "连接「一致性检查」节点，让 Gemini 4 Hydrogen 逐项找茬并一键派生修复…",
];
const promptPlaceholder = ref(translate(placeholderPhrases[0]!));

function applyPreset(text: string) {
  prompt.value = text;
  nextTick(() => promptInput.value?.focus());
}

onMounted(() => {
  window.addEventListener("dragend", clearAttachmentDrag, true);
  window.addEventListener("drop", clearAttachmentDrag, true);
  window.addEventListener("blur", clearAttachmentDrag);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let phraseIndex = 0;
  watch([() => !!prompt.value, locale], ([hasInput], _previous, onCleanup) => {
    if (reduceMotion) {
      promptPlaceholder.value = translate(placeholderPhrases[0]!);
      return;
    }
    if (hasInput) return;
    const segmenter = new Intl.Segmenter(locale.value, { granularity: "grapheme" });
    const phrases = placeholderPhrases.map(phrase => [...segmenter.segment(translate(phrase))].map(part => part.segment));
    let characterCount = 0;
    let deleting = false;
    let timer: ReturnType<typeof setTimeout>;
    promptPlaceholder.value = "";

    function typePlaceholder() {
      const phrase = phrases[phraseIndex]!;
      characterCount += deleting ? -1 : 1;
      promptPlaceholder.value = phrase.slice(0, characterCount).join("");
      let delay = deleting ? 30 : 70;
      if (characterCount === phrase.length) {
        deleting = true;
        delay = 1800;
      } else if (characterCount === 0) {
        deleting = false;
        phraseIndex = (phraseIndex + 1) % placeholderPhrases.length;
        delay = 280;
      }
      timer = setTimeout(typePlaceholder, delay);
    }

    timer = setTimeout(typePlaceholder, 260);
    onCleanup(() => clearTimeout(timer));
  }, { immediate: true });
});

onUnmounted(() => {
  pageLifetime.abort();
  window.removeEventListener("dragend", clearAttachmentDrag, true);
  window.removeEventListener("drop", clearAttachmentDrag, true);
  window.removeEventListener("blur", clearAttachmentDrag);
});
watch(() => props.disabled, isDisabled => {
  if (isDisabled) clearAttachmentDrag();
}, { flush: "sync" });

function submit() {
  if (pendingPastes.value) return;
  emit("create", { directory: workspaceDirectory.value, prompt: prompt.value, attachments: [...promptAttachments.value], model: selectedModel.value, reasoningEffort: reasoningEffort.value });
}

async function pasteAttachments(event: ClipboardEvent) {
  if (props.disabled) return;
  pendingPastes.value++;
  try {
    const pending = getClipboardFiles(event, createPastedTextFile);
    if (!pending) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const files = await pending;
    if (!pageLifetime.signal.aborted) addAttachments(files);
  } catch (error) {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!pageLifetime.signal.aborted) ElMessage.error(error instanceof Error ? error.message : "添加附件失败，请重试");
  } finally {
    pendingPastes.value--;
  }
}

function selectAttachments(event: Event) {
  const input = event.target as HTMLInputElement;
  addAttachments(Array.from(input.files ?? []));
  input.value = "";
}

function clearAttachmentDrag() {
  attachmentDragDepth = 0;
  draggingAttachments.value = false;
}

function dragEnterAttachments(event: DragEvent) {
  if (!event.dataTransfer?.types.includes("Files")) return;
  event.preventDefault();
  event.stopPropagation();
  if (props.disabled) return clearAttachmentDrag();
  attachmentDragDepth++;
  draggingAttachments.value = true;
}

function dragOverAttachments(event: DragEvent) {
  if (!event.dataTransfer?.types.includes("Files")) return;
  event.preventDefault();
  event.stopPropagation();
  event.dataTransfer.dropEffect = props.disabled ? "none" : "copy";
  if (props.disabled) return clearAttachmentDrag();
  attachmentDragDepth = Math.max(1, attachmentDragDepth);
  draggingAttachments.value = true;
}

function dragLeaveAttachments(event: DragEvent) {
  if (!draggingAttachments.value) return;
  attachmentDragDepth = Math.max(0, attachmentDragDepth - 1);
  const target = event.currentTarget;
  if (!attachmentDragDepth || (target instanceof Node && event.relatedTarget instanceof Node && !target.contains(event.relatedTarget))) clearAttachmentDrag();
}

function dropAttachments(event: DragEvent) {
  if (!event.dataTransfer?.types.includes("Files")) return;
  event.preventDefault();
  event.stopPropagation();
  clearAttachmentDrag();
  addAttachments(Array.from(event.dataTransfer.files));
}

function addAttachments(files: File[]) {
  if (props.disabled) return;
  for (const file of files) {
    const readableMimeType = getReadableFileMimeType(file.name, file.type);
    const mimeType = readableMimeType ?? getMediaMimeType(file);
    if (!readableMimeType && !/^(image|video)\//.test(mimeType)) {
      ElMessage.warning("只支持图片、视频和受支持的文本或文档文件");
      continue;
    }
    if (!file.size || file.size > 100 * 1024 * 1024) {
      ElMessage.warning("附件不能为空且不能超过 100 MB");
      continue;
    }
    if (mimeType === "text/plain" && file.size > 400000) {
      ElMessage.warning("文本附件不能超过 400 KB（400000 字节），请缩减内容后重试。");
      continue;
    }
    if (promptAttachments.value.length >= 20) {
      ElMessage.warning("每条消息最多添加 20 个附件");
      break;
    }
    promptAttachments.value.push({ name: file.name, path: "", mimeType, file });
  }
}

async function restoreAttachment(index: number) {
  const attachment = promptAttachments.value[index];
  if (attachment?.mimeType !== "text/plain" || props.disabled) return;
  try {
    const text = await readTextAttachment(attachment);
    const currentIndex = promptAttachments.value.indexOf(attachment);
    if (currentIndex < 0 || props.disabled) return;
    prompt.value += `${prompt.value ? "\n" : ""}${text}`;
    promptAttachments.value.splice(currentIndex, 1);
    await nextTick();
    promptInput.value?.focus();
    promptInput.value?.textarea?.setSelectionRange(prompt.value.length, prompt.value.length);
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : "取回文本失败，请重试");
  }
}
</script>

<style lang="scss" scoped>
.homePanel {
  max-width: 1080px;
  margin: clamp(28px, 5vh, 52px) auto 0;

  .creationPanel {
    margin-bottom: 44px;

    .brand {
      display: flex;
      align-items: center;
      gap: 14px;
      margin-bottom: 24px;

      .brandLogo {
        flex-shrink: 0;
        width: clamp(34px, 3.6vw, 46px);
        height: clamp(34px, 3.6vw, 46px);

        .dark & { filter: invert(1); }
      }

      .brandTitles {
        min-width: 0;

        h1 {
          margin: 0;
          font-size: clamp(22px, 2.6vw, 30px);
          font-weight: 600;
          line-height: 1.3;
          letter-spacing: -0.5px;
        }

        .brandSubtitle {
          margin: 4px 0 0;
          color: var(--el-text-color-secondary);
          font-size: 13px;
          line-height: 1.5;
        }
      }
    }

    .promptArea {
      position: relative;

      .promptCard {
        position: relative;
        border-radius: calc(var(--ui-radius) * 3);
        border-color: var(--el-border-color-light);
        background: color-mix(in srgb, var(--el-bg-color-overlay) 74%, transparent);
        box-shadow: 0 12px 36px rgb(0 0 0 / 6%), inset 0 1px 0 color-mix(in srgb, var(--el-text-color-primary) 4%, transparent);
        transition: border-color 0.2s, box-shadow 0.2s;

        &:focus-within, &.draggingAttachments {
          border-color: var(--el-color-primary-light-5);
          box-shadow: 0 12px 36px rgb(0 0 0 / 6%), 0 0 0 3px color-mix(in srgb, var(--el-color-primary) 8%, transparent);
        }

        :deep(.el-card__body) { padding: 20px 22px 8px; }

        .attachmentDropOverlay {
          position: absolute;
          inset: 0;
          z-index: 2;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 4px;
          border-radius: inherit;
          background: var(--el-bg-color);
          color: var(--el-text-color-primary);
          pointer-events: none;

          > svg { color: var(--el-text-color-secondary); }
          strong { font-size: 14px; font-weight: 500; }
          span { color: var(--el-text-color-secondary); font-size: 12px; }
        }

        .promptAttachments { margin-bottom: 12px; }

        :deep(.el-textarea__inner) {
          padding: 4px 0;
          box-shadow: none;
          background: transparent;
          font-size: 15px;
          line-height: 1.9;
        }

        :deep(.el-card__footer) {
          padding: 8px 14px 14px;
          border-top: 0;
          background: transparent;
        }

        .composerFooter {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;

          .composerTools {
            display: flex;
            align-items: center;
            flex: 1 1 160px;
            min-width: 0;
            gap: 6px;

            .attachmentButton {
              flex-shrink: 0;
              width: 36px;
              height: 36px;
              margin: 0;
              background: var(--el-fill-color-light);
              color: var(--el-text-color-regular);

              &:hover:not(:disabled) {
                background: var(--el-color-primary-light-9);
                color: var(--el-color-primary);
              }
            }

            :deep(.workspaceButton) {
              max-width: calc(100% - 42px);
              height: 36px;
              margin: 0;
              padding: 0 10px;
              border-radius: calc(var(--ui-radius) * 2);
              color: var(--el-text-color-secondary);
            }
          }

          .sendActions {
            display: flex;
            align-items: center;
            justify-content: flex-end;
            min-width: 0;
            max-width: 100%;
            margin-inline-start: auto;
            gap: 8px;

            .modelSelect {
              min-width: 0;
              max-width: 280px;

              :deep(.modelButton) {
                height: 36px;
                border-radius: calc(var(--ui-radius) * 2);
              }
            }

            .sendButton {
              flex-shrink: 0;
              height: 38px;
              margin: 0;
              border-radius: calc(var(--ui-radius) * 2);

              &.is-circle { width: 38px; border-radius: 50%; }
            }
          }
        }
      }

      .quickTemplates {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
        gap: 10px;
        margin-top: 14px;

        .presetChip {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 10px 14px;
          border: 1px solid var(--el-border-color-lighter);
          border-radius: calc(var(--ui-radius) * 2);
          background: color-mix(in srgb, var(--el-bg-color-overlay) 65%, transparent);
          color: var(--el-text-color-primary);
          font: inherit;
          text-align: start;
          cursor: pointer;
          transition: border-color 0.2s, background-color 0.2s;

          strong {
            font-size: 13px;
            font-weight: 500;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          span {
            flex-shrink: 0;
            padding: 2px 8px;
            border-radius: 999px;
            background: var(--el-color-primary-light-9);
            color: var(--el-color-primary);
            font-size: 11px;
            font-weight: 500;
          }

          &:hover:not(:disabled) {
            border-color: var(--el-color-primary-light-5);
            background: var(--el-fill-color-light);
          }
        }
      }

      .workspaceHint {
        margin: 12px 16px 0;
        color: var(--el-text-color-secondary);
        font-size: 12px;
        line-height: 1.7;
      }
    }
  }

  .previewSection, .matrixSection {
    margin-bottom: 36px;

    .sectionHeader {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 16px;

      h2 {
        margin: 0;
        font-size: 17px;
        font-weight: 600;
        line-height: 1.5;
      }

      .moreButton, .studioLink {
        display: inline-flex;
        align-items: center;
        flex-shrink: 0;
        gap: 4px;
        min-height: 32px;
        padding: 0 10px 0 12px;
        border: 0;
        border-radius: calc(var(--ui-radius) * 2);
        background: var(--el-color-primary-light-9);
        color: var(--el-color-primary);
        font: inherit;
        font-size: 13px;
        font-weight: 500;
        text-decoration: none;
        cursor: pointer;

        &:hover { background: var(--el-color-primary-light-8); }
      }
    }

    .previewGrid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 200px), 1fr));
      gap: 16px;
    }

    .matrixGrid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
      gap: 14px;

      .matrixCard {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 16px;
        border: 1px solid var(--el-border-color-lighter);
        border-radius: calc(var(--ui-radius) * 2);
        background: color-mix(in srgb, var(--el-bg-color-overlay) 72%, transparent);

        .cardTop {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;

          .roleBadge {
            padding: 2px 8px;
            border-radius: 999px;
            background: var(--el-color-primary-light-9);
            color: var(--el-color-primary);
            font-size: 11px;
            font-weight: 600;
          }

          .priceBadge {
            color: var(--el-color-success);
            font-size: 12px;
            font-weight: 600;
            font-variant-numeric: tabular-nums;
          }
        }

        h3 {
          margin: 4px 0 0;
          font-size: 15px;
          font-weight: 600;
        }

        code {
          color: var(--el-text-color-secondary);
          font-size: 11px;
        }

        p {
          margin: 4px 0 0;
          color: var(--el-text-color-regular);
          font-size: 12px;
          line-height: 1.6;
        }
      }
    }
  }
}
</style>
