<template>
  <div class="about">
    <div class="brand">
      <div class="brandMark"><img class="brandLogo" :src="logoUrl" alt="Kabuda AI Logo" /></div>
      <div class="brandInfo">
        <h3>Kabuda AI · 无限画布专业制图版</h3>
        <div class="brandMeta">
          <span v-if="currentVersion">v{{ currentVersion }}</span>
          <el-tag type="success" size="small" round>Kabuda Gateway v2.10</el-tag>
        </div>
      </div>
    </div>

    <el-card class="infoCard studioCard" shadow="never">
      <a class="studioLink" href="https://39.96.211.22/" target="_blank" rel="noopener noreferrer" aria-label="打开 Kabuda AI 算力控制台">
        <icon-sparkles class="studioIcon" :size="22" aria-hidden="true" />
        <div class="studioInfo">
          <span class="studioTitle">Kabuda AI 官方多模态算力枢纽</span>
          <span class="studioDesc">https://39.96.211.22 · 21 款视频（含 Seedance 2.6 / 2.6 Flash）+ 8 款生图 + 4 款音频音乐 + 19 款多模态推理（共 52 款 · 人民币实结 · DeepSeek V4 全系官方 5 折）</span>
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
        所有画布工程、原始参考图与精修资产均安全存储于本机工作区目录；仅在发起 AI 生成与一致性检查时加密连接您的专属 Kabuda AI 网关 (https://39.96.211.22)。
      </p>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import axios from "axios";
import { actualPlatform } from "@/lib/platform";
import { IconExternalLink, IconPhotoAi, IconShieldLock, IconSparkles } from "@tabler/icons-vue";
import logoUrl from "@toonflow/assets/logo.svg";
import { desktopUpdateSnapshot as snapshot } from "@/stores/desktopUpdate";

const clientBuild = ref<{ version: string; channel: string }>();
const currentVersion = computed(() => actualPlatform.isDesktop && actualPlatform.isRemoteConnection
  ? clientBuild.value?.version || "2.10.0"
  : snapshot.value?.version || import.meta.env.appVersion || "2.10.0");
const controller = new AbortController();

onMounted(async () => {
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
    padding: 4px 0 12px;

    .brandMark {
      display: grid;
      place-items: center;
      flex-shrink: 0;
      width: 60px;
      height: 60px;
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
        font-size: 19px;
        font-weight: 600;
      }

      .brandMeta {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
        color: var(--el-text-color-secondary);
        font-size: 12px;
      }
    }
  }

  .infoCard {
    min-width: 0;
    border-radius: calc(var(--ui-radius) * 1);

    :deep(.el-card__body) { padding: 16px; }

    .cardHeader {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;

      .cardLabel {
        display: flex;
        align-items: center;
        gap: 8px;
        color: var(--el-text-color-primary);
        font-size: 14px;
        font-weight: 600;
      }
    }

    .featureSummary {
      margin: 10px 0 0;
      color: var(--el-text-color-secondary);
      font-size: 13px;
      line-height: 1.7;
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
</style>
