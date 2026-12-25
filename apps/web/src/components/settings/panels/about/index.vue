<template>
  <div class="about">
    <div class="brand">
      <div class="brandMark"><img class="brandLogo" :src="logoUrl" alt="Kabuda AI Logo" /></div>
      <div class="brandInfo">
        <h3>Kabuda Canvas · 无限画布专业创作台</h3>
        <div class="brandMeta">
          <span v-if="currentVersion" class="versionText" dir="ltr">v{{ currentVersion }}</span>
          <el-tag type="success" size="small" round>Kabuda Gateway v2.11</el-tag>
          <span class="statusPill" :class="statusPill.tone">
            <span class="statusDot" aria-hidden="true" />
            <span>{{ statusPill.label }}</span>
          </span>
        </div>
      </div>
    </div>

    <el-card class="infoCard updateCard" shadow="never">
      <div class="updateTop">
        <div class="updateHeading">
          <div class="cardLabel">
            <icon-cloud-download :size="19" aria-hidden="true" />
            <span>版本与自动更新探测</span>
          </div>
          <div class="updateMeta">
            <span>当前 <strong dir="ltr">v{{ currentVersion }}</strong></span>
            <template v-if="sys?.latestVersion">
              <span class="metaSep" aria-hidden="true">·</span>
              <span>最新 <strong dir="ltr">v{{ sys.latestVersion }}</strong><template v-if="sys.releaseDate"> ({{ sys.releaseDate }})</template></span>
            </template>
            <span class="metaSep" aria-hidden="true">·</span>
            <span>上次检查：{{ lastCheckedText }}</span>
            <span class="metaSep" aria-hidden="true">·</span>
            <span class="sourceChip">{{ sourceLabel }}</span>
          </div>
        </div>
        <el-button
          type="primary"
          size="small"
          :icon="IconRefresh"
          :loading="isChecking"
          :disabled="updateDownloading || desktopUpdateAction === 'apply'"
          @click="handleCheckNow">
          立即检查更新
        </el-button>
      </div>

      <div class="updateSettingsStrip">
        <div class="stripRow">
          <div class="stripText">
            <span class="stripTitle">自动探测新版本</span>
            <span class="stripDesc">启动时与运行期间静默探测，国内官方节点优先，异常时自动兜底 GitHub</span>
          </div>
          <el-switch
            :modelValue="autoCheckUpdate"
            :loading="savingAutoCheck"
            aria-label="自动探测新版本"
            @change="handleToggleAutoCheck" />
        </div>

        <div class="stripDivider" />

        <div class="stripRow catalogRow">
          <div class="stripText">
            <div class="catalogTitleRow">
              <icon-layers-linked :size="15" aria-hidden="true" />
              <span class="stripTitle">模型目录状态</span>
              <span class="catalogCount">已加载 {{ localModelCount }} 个模型<template v-if="sys?.remoteModelCount !== null && sys?.remoteModelCount !== undefined"> · 云端 {{ sys.remoteModelCount }} 个</template></span>
            </div>
            <div v-if="sys?.catalogUpdateAvailable && sys.newModels.length" class="newModelChips">
              <span v-for="modelId in visibleNewModels" :key="modelId" class="modelChip" dir="ltr">{{ modelId }}</span>
              <span v-if="extraNewModelsCount > 0" class="modelChip more">+{{ extraNewModelsCount }}</span>
            </div>
          </div>
          <span v-if="sys?.catalogUpdateAvailable" class="catalogPill notice">发现云端新模型</span>
          <span v-else-if="sys?.checkedAt" class="catalogPill synced">目录已同步</span>
          <span v-else class="catalogPill neutral">待探测</span>
        </div>
      </div>

      <div v-if="displayError" class="updateErrorBanner" role="alert">
        <icon-alert-circle :size="16" aria-hidden="true" />
        <span>{{ displayError }}</span>
      </div>

      <div v-if="showUpdateDetails" class="updateDetailBox">
        <div class="detailHeader">
          <span class="detailTitle">
            <template v-if="hasNewVersion">发现新版本 v{{ latestVersionText }}</template>
            <template v-else>云端模型目录已有新增</template>
          </span>
          <span v-if="sys?.ignored" class="ignoredHint">已忽略此版本红点提醒</span>
        </div>

        <ul v-if="sys?.highlights?.length" class="highlightList">
          <li v-for="(item, idx) in sys.highlights" :key="idx">{{ item }}</li>
        </ul>

        <div v-if="actualPlatform.isLocalDesktop && updateDownloading" class="progressBlock">
          <div class="progressMeta">
            <span>{{ desktopSnapshot?.updateProgress?.phase === "preparing" ? "正在校验与准备安装包..." : "正在下载更新包..." }}</span>
            <span v-if="updatePercentage !== undefined" dir="ltr">{{ updatePercentage }}%</span>
          </div>
          <el-progress :percentage="updatePercentage ?? 0" :indeterminate="updatePercentage === undefined" :strokeWidth="5" :showText="false" />
        </div>

        <div class="actionBar">
          <el-button
            v-if="actualPlatform.isLocalDesktop && desktopSnapshot?.updateReady"
            type="primary"
            size="small"
            :icon="IconDownload"
            :loading="desktopUpdateAction === 'apply'"
            @click="handleNativeApply">
            安装并重启
          </el-button>
          <el-button
            v-else-if="actualPlatform.isLocalDesktop && canNativeInstall"
            type="primary"
            size="small"
            :icon="IconDownload"
            :loading="updateDownloading"
            @click="handleNativeDownload">
            下载并安装更新
          </el-button>

          <el-button
            :type="!(actualPlatform.isLocalDesktop && (desktopSnapshot?.updateReady || canNativeInstall)) ? 'primary' : 'default'"
            size="small"
            :icon="IconCopy"
            @click="handleCopyUpgradePrompt">
            复制 AI 自动升级口令
          </el-button>

          <el-button
            v-if="packageDownloadUrl"
            size="small"
            :icon="IconPackage"
            @click="openExternal(packageDownloadUrl)">
            下载更新包
          </el-button>

          <el-button
            v-if="releasePageUrl"
            size="small"
            :icon="IconExternalLink"
            @click="openExternal(releasePageUrl)">
            查看 GitHub / 下载站
          </el-button>

          <el-button
            v-if="sys?.updateAvailable && !sys.ignored"
            class="ignoreBtn"
            size="small"
            text
            :loading="systemUpdateIgnoring"
            @click="handleIgnoreVersion(sys.latestVersion)">
            忽略此版本
          </el-button>
          <el-button
            v-else-if="sys?.updateAvailable && sys.ignored"
            class="ignoreBtn"
            size="small"
            text
            :loading="systemUpdateIgnoring"
            @click="handleIgnoreVersion('')">
            恢复提醒
          </el-button>
        </div>
      </div>
    </el-card>

    <el-card class="infoCard studioCard" shadow="never">
      <a class="studioLink" href="https://czl88api.top/" target="_blank" rel="noopener noreferrer" aria-label="打开 Kabuda AI 算力控制台">
        <icon-sparkles class="studioIcon" :size="22" aria-hidden="true" />
        <div class="studioInfo">
          <span class="studioTitle">Kabuda AI 官方多模态算力枢纽</span>
          <span class="studioDesc">https://czl88api.top · 21 款视频（含 Seedance 2.6 / 2.6 Flash）+ 8 款生图 + 4 款音频音乐 + 19 款多模态推理（共 52 款 · 人民币实结 · DeepSeek V4 全系官方 5 折）</span>
        </div>
        <icon-external-link class="externalIcon" :size="16" aria-hidden="true" />
      </a>
    </el-card>

    <el-card class="infoCard" shadow="never">
      <div class="cardHeader">
        <div class="cardLabel">
          <icon-photo-ai :size="20" aria-hidden="true" />
          <span>专业图片创作与一致性检查引擎</span>
        </div>
        <el-tag size="small" effect="plain">全链路在线</el-tag>
      </div>
      <p class="featureSummary">
        内置纳米香蕉 3 (8K/14图锁脸)、GPT Image 2.6 Sunburst/Flare (4K特价精修)、TT Image 2.6 (16图排版/透明底)、即梦 5.5，以及基于 GEM 4 Hydrogen 与 GPT-6.3 Astra 的五维视觉一致性检查与一键派生重绘闭环。
      </p>
    </el-card>

    <el-card class="infoCard" shadow="never">
      <div class="cardHeader">
        <div class="cardLabel">
          <icon-shield-lock :size="20" aria-hidden="true" />
          <span>数据与隐私保护</span>
        </div>
        <el-tag size="small" type="success" effect="plain">已关闭一切社区遥测上报</el-tag>
      </div>
      <p class="featureSummary">
        所有画布工程、原始参考图与精修资产均安全存储于本机工作区目录；仅在发起 AI 生成、更新探测与一致性检查时加密连接您的专属 Kabuda AI 网关 (https://czl88api.top)。
      </p>
    </el-card>

    <el-dialog v-model="copyVisible" title="复制 AI 自动升级口令" width="min(620px, calc(100vw - 24px))" alignCenter appendToBody>
      <p class="copyHint">浏览器限制了自动剪贴板写入，请全选下方升级口令并发送给 Antigravity / Claude Code / Codex。</p>
      <el-input :modelValue="agentUpgradePrompt" type="textarea" :autosize="{ minRows: 4, maxRows: 10 }" readonly aria-label="AI 自动升级口令" />
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import axios from "axios";
import { ElMessage } from "element-plus";
import { actualPlatform } from "@/lib/platform";
import { writeClipboardText } from "@/lib/clipboard";
import {
  IconAlertCircle,
  IconCloudDownload,
  IconCopy,
  IconDownload,
  IconExternalLink,
  IconLayersLinked,
  IconPackage,
  IconPhotoAi,
  IconRefresh,
  IconShieldLock,
  IconSparkles,
} from "@tabler/icons-vue";
import logoUrl from "@toonflow/assets/logo.svg";
import {
  autoCheckUpdate,
  checkSystemUpdate,
  desktopUpdateAction,
  desktopUpdateChecking,
  desktopUpdateError,
  desktopUpdateSnapshot as desktopSnapshot,
  fetchSystemUpdate,
  ignoreSystemUpdate,
  runDesktopUpdate,
  setAutoCheckUpdate,
  systemUpdateChecking,
  systemUpdateError,
  systemUpdateIgnoring,
  systemUpdateSnapshot as sys,
} from "@/stores/desktopUpdate";

const DEFAULT_UPGRADE_PROMPT =
  "请帮我把本机 Kabuda Canvas 升级到最新版本：先从 https://github.com/chenzilong0114-hash/kabuda-canvas（或国内镜像 https://czl88api.top/downloads/kabuda-canvas-source.tar.gz）拉取最新源码，保留现有 data/ 目录、登录态与 MCP Token，重新构建并重启 Kabuda Canvas，完成后验证 MCP 10588 端口和最新模型列表。";

const clientBuild = ref<{ version: string; channel: string }>();
const savingAutoCheck = ref(false);
const copyVisible = ref(false);
const controller = new AbortController();

const currentVersion = computed(() => actualPlatform.isDesktop && actualPlatform.isRemoteConnection
  ? clientBuild.value?.version || sys.value?.currentVersion || "2.11.0"
  : desktopSnapshot.value?.version || sys.value?.currentVersion || import.meta.env.appVersion || "2.11.0");

const isChecking = computed(() => systemUpdateChecking.value || desktopUpdateChecking.value);
const updateDownloading = computed(() => desktopUpdateAction.value === "download"
  || (!!desktopSnapshot.value?.updating && !desktopSnapshot.value.updateReady));
const updatePercentage = computed(() => {
  const progress = desktopSnapshot.value?.updateProgress;
  return progress?.total ? Math.min(100, Math.floor(progress.received / progress.total * 100)) : undefined;
});

const hasNewVersion = computed(() => Boolean(sys.value?.updateAvailable || desktopSnapshot.value?.updateAvailable || desktopSnapshot.value?.updateReady));
const latestVersionText = computed(() => sys.value?.latestVersion || desktopSnapshot.value?.latestVersion || "");
const canNativeInstall = computed(() => Boolean(sys.value?.canNativeInstall || (desktopSnapshot.value?.canUpdate && desktopSnapshot.value?.updateAvailable)));
const showUpdateDetails = computed(() => Boolean(hasNewVersion.value || sys.value?.catalogUpdateAvailable));

const localModelCount = computed(() => sys.value?.localModelCount ?? 52);
const visibleNewModels = computed(() => (sys.value?.newModels ?? []).slice(0, 6));
const extraNewModelsCount = computed(() => Math.max(0, (sys.value?.newModels?.length ?? 0) - 6));

const sourceLabel = computed(() => sys.value?.sourceLabel || "官方国内直连");
const agentUpgradePrompt = computed(() => sys.value?.agentUpgradePrompt || DEFAULT_UPGRADE_PROMPT);
const packageDownloadUrl = computed(() => sys.value?.downloads?.sourceTarball || sys.value?.downloads?.sourceZip || "");
const releasePageUrl = computed(() => sys.value?.downloads?.githubReleaseUrl || sys.value?.downloads?.portalUrl || "https://github.com/chenzilong0114-hash/kabuda-canvas");
const displayError = computed(() => systemUpdateError.value || desktopUpdateError.value || "");

const lastCheckedText = computed(() => {
  const ts = sys.value?.checkedAt;
  if (!ts) return "尚未检查";
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
});

const statusPill = computed(() => {
  if (isChecking.value) return { tone: "checking", label: "检查中..." };
  if (sys.value?.status === "error" || (displayError.value && !hasNewVersion.value)) return { tone: "error", label: "探测失败" };
  if (hasNewVersion.value) {
    if (sys.value?.ignored) return { tone: "muted", label: `已忽略 v${latestVersionText.value}` };
    return { tone: "available", label: `发现新版本 v${latestVersionText.value}` };
  }
  if (sys.value?.catalogUpdateAvailable) return { tone: "available", label: "发现云端新模型" };
  if (sys.value?.status === "up-to-date") return { tone: "latest", label: "已是最新版本" };
  return { tone: "muted", label: "等待探测" };
});

async function handleCheckNow() {
  if (isChecking.value) return;
  try {
    const result = await checkSystemUpdate();
    if (result.status === "error") {
      ElMessage.warning(result.error || "更新探测失败，请稍后重试");
    } else if (result.updateAvailable) {
      ElMessage.success(`发现新版本 v${result.latestVersion}`);
    } else if (result.catalogUpdateAvailable) {
      ElMessage.success("云端网关已有新增模型");
    } else {
      ElMessage.success(`当前 v${result.currentVersion} 已是最新版本`);
    }
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : "检查更新失败，请稍后重试");
  }
}

async function handleToggleAutoCheck(value: string | number | boolean) {
  if (savingAutoCheck.value) return;
  savingAutoCheck.value = true;
  try {
    const enabled = Boolean(value);
    const saved = await setAutoCheckUpdate(enabled);
    if (saved) ElMessage.success(enabled ? "已开启自动更新探测" : "已关闭自动更新探测");
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : "保存自动更新设置失败");
  } finally {
    savingAutoCheck.value = false;
  }
}

async function handleIgnoreVersion(version: string) {
  try {
    await ignoreSystemUpdate(version);
    ElMessage.success(version ? `已忽略 v${version} 的角标提醒` : "已恢复新版本角标提醒");
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : "操作失败，请重试");
  }
}

async function handleNativeDownload() {
  try {
    await runDesktopUpdate("download");
    ElMessage.success("更新包下载完成，点击「安装并重启」即可生效");
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : "下载更新失败");
  }
}

async function handleNativeApply() {
  try {
    await runDesktopUpdate("apply");
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : "启动安装程序失败");
  }
}

async function handleCopyUpgradePrompt() {
  try {
    await writeClipboardText(agentUpgradePrompt.value);
    ElMessage.success("已复制 AI 自动升级口令，发送给 Antigravity / Claude Code 即可一键升级");
  } catch {
    copyVisible.value = true;
  }
}

function openExternal(url: string) {
  if (!url) return;
  window.open(url, "_blank", "noopener,noreferrer");
}

onMounted(async () => {
  void fetchSystemUpdate().catch(() => {});
  if (!actualPlatform.isDesktop || !actualPlatform.isRemoteConnection) return;
  try {
    const { data } = await axios.get<{ data: { version: string; channel: string } }>("/api/desktop/update", { signal: controller.signal, timeout: 10000 });
    clientBuild.value = data.data;
  } catch {
    // 忽略远程构建标识读取异常
  }
});

onBeforeUnmount(() => controller.abort());
</script>

<style lang="scss" scoped>
.about {
  display: flex;
  flex-direction: column;
  gap: 12px;

  .brand {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 4px 0 8px;

    .brandMark {
      display: grid;
      place-items: center;
      flex-shrink: 0;
      width: 60px;
      height: 60px;
      border: 1px solid var(--el-border-color-light);
      border-radius: calc(var(--ui-radius) * 1.5);
      background: var(--el-fill-color-light);

      .brandLogo {
        width: 42px;
        height: 42px;
        object-fit: contain;

        .dark & { filter: invert(1); }
      }
    }

    .brandInfo {
      min-width: 0;

      h3 {
        margin: 0 0 8px;
        color: var(--el-text-color-primary);
        font-size: 18px;
        font-weight: 600;
        letter-spacing: -0.01em;
      }

      .brandMeta {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
        color: var(--el-text-color-secondary);
        font-size: 12px;

        .versionText {
          font-weight: 600;
          color: var(--el-text-color-regular);
          font-variant-numeric: tabular-nums;
        }
      }
    }
  }

  .statusPill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 2px 9px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 500;
    line-height: 1.5;
    border: 1px solid var(--el-border-color-light);

    .statusDot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: currentColor;
    }

    &.latest {
      color: #10b981;
      background: rgba(16, 185, 129, 0.12);
      border-color: rgba(16, 185, 129, 0.28);
    }

    &.available {
      color: #60a5fa;
      background: rgba(59, 130, 246, 0.14);
      border-color: rgba(59, 130, 246, 0.34);

      html[theme-mode="light"] & {
        color: #2563eb;
      }
    }

    &.checking {
      color: var(--el-color-primary);
      background: var(--el-color-primary-light-9);
      border-color: var(--el-color-primary-light-7);
    }

    &.error {
      color: var(--el-color-danger);
      background: rgba(239, 68, 68, 0.12);
      border-color: rgba(239, 68, 68, 0.28);
    }

    &.muted {
      color: var(--el-text-color-secondary);
      background: var(--el-fill-color-light);
    }
  }

  .infoCard {
    min-width: 0;
    border: 1px solid var(--el-border-color-light);
    border-radius: calc(var(--ui-radius) * 1);
    background: var(--el-bg-color-overlay);

    :deep(.el-card__body) { padding: 16px; }

    .cardHeader {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
    }

    .cardLabel {
      display: flex;
      align-items: center;
      gap: 8px;
      color: var(--el-text-color-primary);
      font-size: 14px;
      font-weight: 600;
    }

    .featureSummary {
      margin: 10px 0 0;
      color: var(--el-text-color-secondary);
      font-size: 13px;
      line-height: 1.7;
    }

    &.updateCard {
      display: flex;
      flex-direction: column;

      .updateTop {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 12px;
      }

      .updateHeading {
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-width: 0;
        flex: 1;
      }

      .updateMeta {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px;
        font-size: 12px;
        color: var(--el-text-color-secondary);
        font-variant-numeric: tabular-nums;

        strong {
          color: var(--el-text-color-regular);
          font-weight: 600;
        }

        .metaSep {
          opacity: 0.45;
        }

        .sourceChip {
          padding: 1px 7px;
          border-radius: 6px;
          background: var(--el-fill-color-light);
          border: 1px solid var(--el-border-color-lighter);
          color: var(--el-text-color-regular);
          font-size: 11px;
        }
      }

      .updateSettingsStrip {
        margin-top: 14px;
        padding: 12px 14px;
        border-radius: calc(var(--ui-radius) * 0.85);
        background: var(--el-fill-color-extra-light);
        border: 1px solid var(--el-border-color-lighter);
        display: flex;
        flex-direction: column;
        gap: 10px;

        .stripDivider {
          height: 1px;
          background: var(--el-border-color-lighter);
        }

        .stripRow {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;

          .stripText {
            display: flex;
            flex-direction: column;
            gap: 3px;
            min-width: 0;
            flex: 1;
          }

          .stripTitle {
            font-size: 13px;
            font-weight: 500;
            color: var(--el-text-color-primary);
          }

          .stripDesc {
            font-size: 12px;
            color: var(--el-text-color-secondary);
            line-height: 1.5;
          }
        }

        .catalogTitleRow {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 6px;
          color: var(--el-text-color-secondary);

          .catalogCount {
            font-size: 12px;
            color: var(--el-text-color-secondary);
            font-variant-numeric: tabular-nums;
          }
        }

        .newModelChips {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin-top: 6px;

          .modelChip {
            padding: 2px 8px;
            border-radius: 6px;
            font-size: 11px;
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            color: #60a5fa;
            background: rgba(59, 130, 246, 0.12);
            border: 1px solid rgba(59, 130, 246, 0.25);

            html[theme-mode="light"] & { color: #2563eb; }
            &.more { color: var(--el-text-color-secondary); background: var(--el-fill-color-light); border-color: var(--el-border-color-light); }
          }
        }

        .catalogPill {
          flex-shrink: 0;
          padding: 2px 9px;
          border-radius: 999px;
          font-size: 11px;
          font-weight: 500;

          &.synced {
            color: #10b981;
            background: rgba(16, 185, 129, 0.12);
            border: 1px solid rgba(16, 185, 129, 0.25);
          }

          &.notice {
            color: #60a5fa;
            background: rgba(59, 130, 246, 0.14);
            border: 1px solid rgba(59, 130, 246, 0.32);

            html[theme-mode="light"] & { color: #2563eb; }
          }

          &.neutral {
            color: var(--el-text-color-secondary);
            background: var(--el-fill-color-light);
            border: 1px solid var(--el-border-color-lighter);
          }
        }
      }

      .updateErrorBanner {
        margin-top: 12px;
        padding: 9px 12px;
        border-radius: calc(var(--ui-radius) * 0.75);
        background: rgba(239, 68, 68, 0.1);
        border: 1px solid rgba(239, 68, 68, 0.24);
        color: var(--el-color-danger);
        font-size: 12px;
        line-height: 1.5;
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .updateDetailBox {
        margin-top: 12px;
        padding: 14px;
        border-radius: calc(var(--ui-radius) * 0.85);
        background: color-mix(in srgb, var(--el-color-primary) 7%, var(--el-bg-color-overlay));
        border: 1px solid color-mix(in srgb, var(--el-color-primary) 26%, var(--el-border-color-light));
        display: flex;
        flex-direction: column;
        gap: 10px;

        .detailHeader {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          flex-wrap: wrap;

          .detailTitle {
            font-size: 13px;
            font-weight: 600;
            color: var(--el-text-color-primary);
          }

          .ignoredHint {
            font-size: 11px;
            color: var(--el-text-color-secondary);
          }
        }

        .highlightList {
          margin: 0;
          padding-inline-start: 18px;
          color: var(--el-text-color-regular);
          font-size: 12.5px;
          line-height: 1.65;

          li + li {
            margin-top: 4px;
          }
        }

        .progressBlock {
          display: flex;
          flex-direction: column;
          gap: 6px;

          .progressMeta {
            display: flex;
            justify-content: space-between;
            font-size: 12px;
            color: var(--el-text-color-secondary);
            font-variant-numeric: tabular-nums;
          }
        }

        .actionBar {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 2px;

          .el-button {
            margin-left: 0;
          }

          .ignoreBtn {
            color: var(--el-text-color-secondary);
          }
        }
      }
    }

    &.studioCard {
      :deep(.el-card__body) { padding: 0; }

      .studioLink {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 16px;
        color: var(--el-text-color-primary);
        text-decoration: none;

        .studioIcon {
          flex-shrink: 0;
          color: var(--el-color-primary);
        }

        .studioInfo {
          display: flex;
          flex: 1;
          flex-direction: column;
          gap: 4px;
          min-width: 0;

          .studioTitle { font-size: 14px; font-weight: 600; }
          .studioDesc { color: var(--el-text-color-secondary); font-size: 12px; }
        }

        .externalIcon {
          flex-shrink: 0;
          color: var(--el-text-color-secondary);
        }
      }
    }
  }
}

.copyHint {
  margin: 0 0 10px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
  line-height: 1.6;
}
</style>
