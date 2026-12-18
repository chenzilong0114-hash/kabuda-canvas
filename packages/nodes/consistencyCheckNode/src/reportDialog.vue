<template>
  <el-dialog v-model="visible" title="视觉一致性深度质检报告" width="min(980px, calc(100vw - 32px))" alignCenter appendToBody destroyOnClose>
    <div v-if="report" class="reportContainer">
      <header class="reportSummary">
        <div class="summaryMain">
          <div class="summaryBadges">
            <el-tag size="small" type="primary" effect="dark">{{ presetConfig.label }}</el-tag>
            <el-tag size="small" type="info" effect="plain">裁判：{{ report.modelId }}</el-tag>
            <el-tag size="small" effect="plain">达标线 ≥ {{ report.passThreshold }} 分</el-tag>
          </div>
          <p class="globalText">{{ report.globalSummary }}</p>
        </div>
        <div v-if="anchorUrls.length" class="anchorStrip">
          <span class="stripLabel">基准锚点</span>
          <div class="anchorThumbs">
            <img v-for="(url, idx) in anchorUrls" :key="idx" :src="url" :alt="`基准图 ${idx + 1}`" class="anchorThumb" />
          </div>
        </div>
      </header>

      <div class="candidateCards">
        <article v-for="(item, idx) in report.items" :key="item.index" class="candidateCard" :class="item.verdict">
          <div class="cardVisual">
            <div class="imageBox">
              <img v-if="candidateUrls[idx]" :src="candidateUrls[idx]" :alt="`待检图 #${item.index}`" />
              <div v-else class="imagePlaceholder">待检图 #{{ item.index }}</div>
              <span class="indexBadge">#{{ item.index }}</span>
              <span v-if="idx === report.bestCandidateIndex" class="bestBadge">优选输出</span>
            </div>
            <div class="scoreBox">
              <strong class="scoreNumber" :class="item.verdict">{{ item.overallScore }}</strong>
              <el-tag size="small" :type="verdictTagType(item.verdict)">{{ verdictLabel(item.verdict) }}</el-tag>
            </div>
          </div>

          <div class="cardDetails">
            <p class="itemSummary">{{ item.summary }}</p>

            <div class="dimensionGrid">
              <div v-for="(dimLabel, dimKey) in presetConfig.dimensionLabels" :key="dimKey" class="dimensionItem">
                <div class="dimensionMeta">
                  <span>{{ dimLabel }}</span>
                  <strong>{{ item.dimensions[dimKey] }}</strong>
                </div>
                <el-progress :percentage="item.dimensions[dimKey]" :strokeWidth="6" :showText="false" :status="scoreStatus(item.dimensions[dimKey], report.passThreshold)" />
              </div>
            </div>

            <div v-if="item.issues.length" class="issueSection">
              <span class="sectionTitle">检出一致性偏差（{{ item.issues.length }} 项）</span>
              <ul class="issueList">
                <li v-for="(issue, iIdx) in item.issues" :key="iIdx">{{ issue }}</li>
              </ul>
            </div>
            <div v-else class="passNotice">未检出明显一致性偏差，主体特征与画风高度吻合。</div>

            <div class="repairSection">
              <div class="repairHeader">
                <span class="sectionTitle">针对性修复重绘提示词（推荐模型：<code>{{ item.recommendedImageModel }}</code>）</span>
                <div class="repairActions">
                  <el-button size="small" text @click="emit('selectBest', idx)">设为输出图</el-button>
                  <el-button size="small" type="primary" :icon="IconWand" @click="emit('spawnRepair', idx)">一键派生修复生图节点</el-button>
                </div>
              </div>
              <el-input v-model="item.fixPrompt" type="textarea" :autosize="{ minRows: 2, maxRows: 4 }" aria-label="修复提示词" />
            </div>
          </div>
        </article>
      </div>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { ElButton, ElDialog, ElInput, ElProgress, ElTag } from "element-plus";
import { IconWand } from "@tabler/icons-vue";
import { auditPresets, type CandidateAuditItem, type ConsistencyAuditReport } from "./auditEngine";

const props = defineProps<{
  report?: ConsistencyAuditReport;
  anchorUrls: string[];
  candidateUrls: string[];
}>();
const visible = defineModel<boolean>({ default: false });
const emit = defineEmits<{
  spawnRepair: [candidateIndex: number];
  selectBest: [candidateIndex: number];
}>();

const presetConfig = computed(() => auditPresets[props.report?.preset ?? "character"]);

function verdictLabel(verdict: CandidateAuditItem["verdict"]) {
  if (verdict === "pass") return "一致达标";
  if (verdict === "warn") return "轻微偏移";
  return "需重绘修复";
}

function verdictTagType(verdict: CandidateAuditItem["verdict"]) {
  if (verdict === "pass") return "success";
  if (verdict === "warn") return "warning";
  return "danger";
}

function scoreStatus(score: number, threshold: number) {
  if (score >= threshold) return "success";
  if (score >= Math.max(50, threshold - 15)) return "warning";
  return "exception";
}
</script>

<style lang="scss" scoped>
.reportContainer {
  display: grid;
  gap: 18px;
  max-height: 74dvh;
  overflow-y: auto;
  padding-right: 4px;

  .reportSummary {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 14px 16px;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: var(--ui-radius-large);
    background: var(--el-fill-color-extra-light);

    .summaryMain {
      flex: 1 1 320px;
      min-width: 0;

      .summaryBadges {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 8px;
      }

      .globalText {
        margin: 0;
        color: var(--el-text-color-primary);
        font-size: 13px;
        line-height: 1.6;
      }
    }

    .anchorStrip {
      display: flex;
      align-items: center;
      gap: 10px;

      .stripLabel {
        color: var(--el-text-color-secondary);
        font-size: 12px;
        white-space: nowrap;
      }

      .anchorThumbs {
        display: flex;
        gap: 6px;

        .anchorThumb {
          width: 52px;
          height: 52px;
          object-fit: cover;
          border-radius: var(--ui-radius);
          border: 1px solid var(--el-border-color);
        }
      }
    }
  }

  .candidateCards {
    display: grid;
    gap: 14px;

    .candidateCard {
      display: grid;
      grid-template-columns: 180px minmax(0, 1fr);
      gap: 16px;
      padding: 16px;
      border: 1px solid var(--el-border-color-light);
      border-radius: var(--ui-radius-large);
      background: var(--el-bg-color);

      &.pass { border-color: color-mix(in srgb, var(--el-color-success) 40%, var(--el-border-color-light)); }
      &.warn { border-color: color-mix(in srgb, var(--el-color-warning) 45%, var(--el-border-color-light)); }
      &.fail { border-color: color-mix(in srgb, var(--el-color-danger) 45%, var(--el-border-color-light)); }

      .cardVisual {
        display: flex;
        flex-direction: column;
        gap: 10px;

        .imageBox {
          position: relative;
          aspect-ratio: 1;
          overflow: hidden;
          border-radius: var(--ui-radius);
          background: var(--el-fill-color-light);

          img {
            width: 100%;
            height: 100%;
            object-fit: cover;
          }

          .imagePlaceholder {
            display: grid;
            place-items: center;
            height: 100%;
            color: var(--el-text-color-secondary);
            font-size: 12px;
          }

          .indexBadge {
            position: absolute;
            top: 6px;
            left: 6px;
            padding: 2px 7px;
            border-radius: 6px;
            background: rgb(0 0 0 / 68%);
            color: #fff;
            font-size: 11px;
            font-weight: 600;
          }

          .bestBadge {
            position: absolute;
            bottom: 6px;
            right: 6px;
            padding: 2px 8px;
            border-radius: 6px;
            background: var(--el-color-success);
            color: #fff;
            font-size: 11px;
            font-weight: 600;
          }
        }

        .scoreBox {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 6px 10px;
          border-radius: var(--ui-radius);
          background: var(--el-fill-color-light);

          .scoreNumber {
            font-size: 22px;
            font-weight: 700;
            font-variant-numeric: tabular-nums;

            &.pass { color: var(--el-color-success); }
            &.warn { color: var(--el-color-warning); }
            &.fail { color: var(--el-color-danger); }
          }
        }
      }

      .cardDetails {
        display: grid;
        gap: 12px;
        min-width: 0;

        .itemSummary {
          margin: 0;
          font-size: 14px;
          font-weight: 600;
          color: var(--el-text-color-primary);
        }

        .dimensionGrid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
          gap: 10px 14px;

          .dimensionItem {
            display: grid;
            gap: 4px;

            .dimensionMeta {
              display: flex;
              justify-content: space-between;
              font-size: 12px;
              color: var(--el-text-color-regular);

              strong { font-variant-numeric: tabular-nums; }
            }
          }
        }

        .sectionTitle {
          font-size: 12px;
          font-weight: 600;
          color: var(--el-text-color-secondary);

          code {
            color: var(--el-color-primary);
            font-size: 12px;
          }
        }

        .issueSection {
          display: grid;
          gap: 6px;
          padding: 10px 12px;
          border-radius: var(--ui-radius);
          background: color-mix(in srgb, var(--el-color-danger) 7%, var(--el-fill-color-extra-light));

          .issueList {
            margin: 0;
            padding-left: 18px;
            font-size: 12px;
            line-height: 1.65;
            color: var(--el-text-color-primary);
          }
        }

        .passNotice {
          padding: 8px 12px;
          border-radius: var(--ui-radius);
          background: color-mix(in srgb, var(--el-color-success) 9%, var(--el-fill-color-extra-light));
          color: var(--el-color-success);
          font-size: 12px;
        }

        .repairSection {
          display: grid;
          gap: 8px;

          .repairHeader {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 8px;

            .repairActions {
              display: flex;
              gap: 6px;
            }
          }
        }
      }

      @media (max-width: 680px) {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  }
}
</style>
