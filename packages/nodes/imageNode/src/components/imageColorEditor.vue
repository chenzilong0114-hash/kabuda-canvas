<template>
  <div class="colorEditor">
    <div class="colorStage">
      <div v-if="previewSrc" class="imageFrame" :style="dimensions ? { '--imageRatio': dimensions.width / dimensions.height } : undefined">
        <img
          ref="imageEl"
          :src="previewSrc"
          class="gradedImage"
          :style="{ filter: original ? 'none' : `url(#${filterId})` }"
          alt="图片调色预览"
          draggable="false"
          @load="onImageLoad"
          @error="onImageError" />
        <div v-if="ready && !original && svgParams.vignetteOpacity > 0" class="vignetteOverlay" :style="vignetteStyle" aria-hidden="true" />
        <svg v-if="ready && !original && svgParams.grainOpacity > 0" class="grainOverlay" :style="grainStyle" aria-hidden="true">
          <rect width="100%" height="100%" :filter="`url(#${grainFilterId})`" />
        </svg>
        <template v-if="ready && splitCompare && !original">
          <img
            :src="previewSrc"
            class="originalImage"
            :style="{ clipPath: `inset(0 ${100 - split}% 0 0)` }"
            alt=""
            draggable="false"
            aria-hidden="true" />
          <div
            class="splitSurface"
            role="slider"
            tabindex="0"
            :aria-label="translate('对比分屏')"
            :aria-valuemin="0"
            :aria-valuemax="100"
            :aria-valuenow="split"
            :aria-valuetext="`${split}%`"
            @pointerdown.prevent="beginSplitDrag"
            @pointermove="moveSplitDrag"
            @keydown="handleSplitKey">
            <span v-if="split > 16" class="splitBadge leftBadge">{{ translate('原图') }}</span>
            <span v-if="split < 84" class="splitBadge rightBadge">{{ translate('调色后') }}</span>
            <div class="splitLine" :style="{ left: `${split}%` }">
              <span class="splitHandle" aria-hidden="true">
                <svg viewBox="0 0 12 12" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M4.2 3L1.5 6l2.7 3M7.8 3l2.7 3-2.7 3" />
                </svg>
              </span>
            </div>
          </div>
        </template>
      </div>
      <span v-if="!ready" class="stageStatus" role="status">{{ previewError || translate('正在读取原图…') }}</span>
      <svg width="0" height="0" aria-hidden="true" class="filterDefs">
        <defs>
          <filter :id="filterId" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
            <feColorMatrix type="matrix" :values="svgParams.colorMatrix" />
            <feComponentTransfer>
              <feFuncR type="table" :tableValues="svgParams.redCurve" />
              <feFuncG type="table" :tableValues="svgParams.greenCurve" />
              <feFuncB type="table" :tableValues="svgParams.blueCurve" />
            </feComponentTransfer>
            <feConvolveMatrix v-if="svgParams.sharpness > 0" order="5" :kernelMatrix="svgParams.sharpenKernel" divisor="1" preserveAlpha="true" />
          </filter>
          <filter :id="grainFilterId" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="2" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
        </defs>
      </svg>
    </div>

    <div class="toolbarRow">
      <div class="compareActions">
        <el-button size="small" :icon="IconColumns2" :type="splitCompare && !original ? 'primary' : 'default'" :disabled="!ready"
          :aria-pressed="splitCompare && !original" @click="toggleSplitCompare">{{ translate('对比分屏') }}</el-button>
        <el-button size="small" :icon="IconEye" :type="original ? 'primary' : 'default'" :disabled="!ready" :aria-pressed="original"
          @click="toggleOriginal">{{ original ? translate('返回调色预览') : translate('查看原图') }}</el-button>
        <span v-if="modifiedCount" class="modifiedPill">已调 {{ modifiedCount }} 项</span>
        <el-button text size="small" :icon="IconRestore" :disabled="!modifiedCount" @click="reset">{{ translate('重置全部') }}</el-button>
      </div>
      <div v-show="histogramReady" class="histogramBox" :title="original ? translate('RGB 直方图（原图）') : translate('RGB 直方图（实时）')">
        <canvas ref="histogramCanvas" class="histogramCanvas" aria-label="RGB 直方图" />
        <span class="histogramTag" aria-hidden="true">RGB</span>
      </div>
    </div>

    <div class="presetSection">
      <div class="sectionHeader">
        <span class="sectionTitle">{{ translate('调色预设') }}</span>
        <div class="segmentedTabs" role="tablist" :aria-label="translate('预设分类')">
          <button v-for="category in COLOR_GRADING_PRESET_CATEGORIES" :key="category.id" type="button" role="tab"
            :aria-selected="activePresetCategory === category.id"
            :class="{ active: activePresetCategory === category.id, hasMatch: selectedPreset?.category === category.id }"
            @click="activePresetCategory = category.id">
            {{ translate(category.label) }}
          </button>
        </div>
      </div>
      <div class="colorPresets" role="group" :aria-label="translate('调色预设')">
        <button v-for="preset in visiblePresets" :key="preset.id" type="button" class="presetChip"
          :class="{ active: selectedPreset?.id === preset.id }" :aria-pressed="selectedPreset?.id === preset.id"
          @click="applyPreset(preset)">
          <span class="presetSwatch" :style="{ background: `linear-gradient(135deg, ${preset.swatch[0]}, ${preset.swatch[1]})` }" aria-hidden="true" />
          <span>{{ translate(preset.label) }}</span>
        </button>
      </div>
    </div>

    <div class="fineSection">
      <div class="sectionHeader">
        <div class="segmentedTabs" role="tablist" :aria-label="translate('调色分组')">
          <button v-for="section in COLOR_GRADING_SECTIONS" :key="section.id" type="button" role="tab"
            :aria-selected="activeSection === section.id" :class="{ active: activeSection === section.id }"
            @click="activeSection = section.id">
            {{ translate(section.label) }}
            <em v-if="sectionModifiedCounts[section.id]" class="tabCount">{{ sectionModifiedCounts[section.id] }}</em>
          </button>
        </div>
        <span class="resetHint">{{ translate('双击滑块重置单项') }}</span>
      </div>
      <div class="colorControls">
        <div v-for="field in activeFields" :key="field.key" class="colorControl"
          :class="{ modified: isFieldModified(field), hasGradient: !!field.trackGradient }"
          :style="field.trackGradient ? { '--trackGradient': field.trackGradient } : undefined"
          :title="translate('双击重置此项')" @dblclick="resetField(field)">
          <div class="controlHead">
            <span class="controlLabel"><i v-if="isFieldModified(field)" class="modDot" aria-hidden="true" />{{ translate(field.label) }}</span>
            <output>{{ formatColorGradingValue(field.key, values[field.key]) }}</output>
          </div>
          <el-slider :modelValue="Number(values[field.key] ?? field.value)" :min="field.min" :max="field.max" :step="field.step"
            :showTooltip="false" :aria-label="translate(field.label)" @input="value => change(field.key, Number(value))" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, useId, watch } from "vue";
import { ElButton, ElSlider } from "element-plus";
import { IconColumns2, IconEye, IconRestore } from "@tabler/icons-vue";
import { translate } from "@toonflow/i18n/vue";
import { useMediaPreview } from "@toonflow/node-shared/mediaPreview";
import type { MediaTool } from "@toonflow/node-shared/mediaTools";
import type { NodeMediaValue } from "@toonflow/nodes-scaffold/runtime";
import {
  buildSvgFilterParams,
  COLOR_GRADING_DEFAULTS,
  COLOR_GRADING_FIELDS,
  COLOR_GRADING_PRESET_CATEGORIES,
  COLOR_GRADING_PRESETS,
  COLOR_GRADING_SECTIONS,
  computeColorGradingHistogram,
  countModifiedColorGradingFields,
  drawRgbHistogram,
  findMatchingColorGradingPreset,
  formatColorGradingValue,
  getPresetColorGradingValues,
  type ColorGradingField,
  type ColorGradingPreset,
  type ColorGradingPresetCategoryId,
  type ColorGradingSectionId,
} from "@toonflow/node-shared/colorGrading";

const props = defineProps<{ tool: MediaTool; source: NodeMediaValue; src: string; values: Record<string, string | number> }>();
const emit = defineEmits<{ updateValues: [values: Record<string, number>]; ready: [ready: boolean] }>();

const uid = useId().replace(/\W/g, "");
const filterId = "imageGrade" + uid;
const grainFilterId = "imageGrain" + uid;

const { src: previewSrc, error: previewError, handleLoaded, handleError } = useMediaPreview(() => props.src, "image");
const imageEl = ref<HTMLImageElement>();
const histogramCanvas = ref<HTMLCanvasElement>();
const dimensions = shallowRef<{ width: number; height: number }>();
const ready = computed(() => !previewError.value && !!dimensions.value);

const original = ref(false);
const splitCompare = ref(false);
const split = ref(50);
const activePresetCategory = ref<ColorGradingPresetCategoryId>("film");
const activeSection = ref<ColorGradingSectionId>("tone");
const histogramReady = ref(false);

let sampleCanvas: HTMLCanvasElement | undefined;
let samplePixels: Uint8ClampedArray | undefined;
let histogramRaf = 0;

const svgParams = computed(() => buildSvgFilterParams(props.values));
const selectedPreset = computed(() => findMatchingColorGradingPreset(props.values));
const modifiedCount = computed(() => countModifiedColorGradingFields(props.values));
const visiblePresets = computed(() => COLOR_GRADING_PRESETS.filter(preset => preset.category === activePresetCategory.value));
const activeFields = computed(() => COLOR_GRADING_FIELDS.filter(field => field.section === activeSection.value));

const sectionModifiedCounts = computed<Record<ColorGradingSectionId, number>>(() => {
  const counts: Record<ColorGradingSectionId, number> = { tone: 0, color: 0, finish: 0 };
  for (const field of COLOR_GRADING_FIELDS) {
    if (isFieldModified(field)) counts[field.section]++;
  }
  return counts;
});

const vignetteStyle = computed(() => ({
  background: `radial-gradient(ellipse at center, transparent 38%, rgba(0, 0, 0, ${svgParams.value.vignetteOpacity.toFixed(3)}) 100%)`,
  clipPath: splitCompare.value ? `inset(0 0 0 ${split.value}%)` : undefined,
}));

const grainStyle = computed(() => ({
  opacity: svgParams.value.grainOpacity,
  clipPath: splitCompare.value ? `inset(0 0 0 ${split.value}%)` : undefined,
}));

function isFieldModified(field: ColorGradingField) {
  const current = Number(props.values[field.key] ?? field.value);
  return Math.abs(current - field.value) >= 1e-4;
}

watch(previewSrc, () => {
  dimensions.value = undefined;
  samplePixels = undefined;
  histogramReady.value = false;
}, { flush: "sync" });

watch(ready, value => emit("ready", value), { immediate: true });

function onImageLoad(event: Event) {
  if (!handleLoaded(event) || !imageEl.value) return;
  const img = imageEl.value;
  if (!img.naturalWidth || !img.naturalHeight) return;
  dimensions.value = { width: img.naturalWidth, height: img.naturalHeight };
  captureImageHistogram(img);
}

function onImageError(event: Event) {
  dimensions.value = undefined;
  samplePixels = undefined;
  histogramReady.value = false;
  handleError(event);
}

function captureImageHistogram(img: HTMLImageElement) {
  try {
    if (!sampleCanvas) sampleCanvas = document.createElement("canvas");
    const targetW = 160;
    const targetH = Math.max(48, Math.min(120, Math.round((img.naturalHeight / img.naturalWidth) * targetW)));
    sampleCanvas.width = targetW;
    sampleCanvas.height = targetH;
    const ctx = sampleCanvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    ctx.drawImage(img, 0, 0, targetW, targetH);
    samplePixels = ctx.getImageData(0, 0, targetW, targetH).data;
    histogramReady.value = true;
    scheduleHistogramRender();
  } catch {
    samplePixels = undefined;
    histogramReady.value = false;
  }
}

function scheduleHistogramRender() {
  if (!samplePixels || histogramRaf) return;
  histogramRaf = requestAnimationFrame(() => {
    histogramRaf = 0;
    const canvas = histogramCanvas.value;
    if (!canvas || !samplePixels) return;
    const data = computeColorGradingHistogram(samplePixels, props.values, original.value);
    drawRgbHistogram(canvas, data);
  });
}

watch(() => [props.values, original.value], () => {
  if (histogramReady.value) scheduleHistogramRender();
}, { deep: true });

onBeforeUnmount(() => {
  if (histogramRaf) cancelAnimationFrame(histogramRaf);
  if (sampleCanvas) sampleCanvas.width = sampleCanvas.height = 0;
});

function toggleSplitCompare() {
  original.value = false;
  splitCompare.value = !splitCompare.value;
}

function toggleOriginal() {
  original.value = !original.value;
}

function updateSplitFromPointer(event: PointerEvent) {
  const surface = event.currentTarget as HTMLElement;
  const bounds = surface.getBoundingClientRect();
  if (!bounds.width) return;
  split.value = Math.round(Math.min(100, Math.max(0, ((event.clientX - bounds.left) / bounds.width) * 100)));
}

function beginSplitDrag(event: PointerEvent) {
  if (event.button !== 0) return;
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  updateSplitFromPointer(event);
}

function moveSplitDrag(event: PointerEvent) {
  const surface = event.currentTarget as HTMLElement;
  if (!surface.hasPointerCapture(event.pointerId)) return;
  updateSplitFromPointer(event);
}

function handleSplitKey(event: KeyboardEvent) {
  const step = event.shiftKey ? 10 : 2;
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    split.value = Math.max(0, split.value - step);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    split.value = Math.min(100, split.value + step);
  }
}

function change(key: string, value: number) {
  original.value = false;
  emit("updateValues", { [key]: value });
}

function resetField(field: ColorGradingField) {
  original.value = false;
  emit("updateValues", { [field.key]: field.value });
}

function applyPreset(preset: ColorGradingPreset) {
  original.value = false;
  emit("updateValues", getPresetColorGradingValues(preset));
}

function reset() {
  original.value = false;
  emit("updateValues", { ...COLOR_GRADING_DEFAULTS });
}
</script>

<style scoped lang="scss">
.colorEditor {
  display: grid;
  gap: 10px;

  .colorStage {
    --previewHeight: clamp(160px, 36dvh, 330px);
    position: relative;
    display: grid;
    place-items: center;
    min-height: 160px;
    max-height: var(--previewHeight);
    border-radius: var(--el-border-radius-base);
    background: #101114;
    overflow: hidden;

    .filterDefs { position: absolute; pointer-events: none; }

    .stageStatus {
      padding: 16px;
      color: var(--el-text-color-secondary);
      font-size: 12px;
    }

    .imageFrame {
      position: relative;
      min-width: 0;
      width: min(100%, calc(var(--previewHeight) * var(--imageRatio, 1.5)));
      overflow: hidden;

      .gradedImage {
        display: block;
        width: 100%;
        max-height: var(--previewHeight);
        object-fit: contain;
        pointer-events: none;
      }

      .originalImage,
      .vignetteOverlay,
      .grainOverlay {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
      }

      .originalImage { display: block; object-fit: contain; }
      .grainOverlay { mix-blend-mode: overlay; }

      .splitSurface {
        position: absolute;
        inset: 0;
        cursor: ew-resize;
        touch-action: none;
        user-select: none;

        &:focus-visible { outline: 2px solid var(--el-color-primary); outline-offset: -2px; }

        .splitBadge {
          position: absolute;
          top: 8px;
          padding: 2px 7px;
          border-radius: 999px;
          background: rgba(15, 17, 22, 0.72);
          border: 1px solid rgba(255, 255, 255, 0.14);
          color: #f4f4f5;
          font-size: 11px;
          line-height: 16px;
          backdrop-filter: blur(6px);
          pointer-events: none;

          &.leftBadge { left: 10px; }
          &.rightBadge { right: 10px; }
        }

        .splitLine {
          position: absolute;
          top: 0;
          bottom: 0;
          width: 0;
          border-inline-start: 1.5px solid rgba(255, 255, 255, 0.9);
          box-shadow: 0 0 8px rgba(0, 0, 0, 0.55);
          pointer-events: none;

          .splitHandle {
            position: absolute;
            top: 50%;
            left: -1px;
            transform: translate(-50%, -50%);
            width: 24px;
            height: 24px;
            border-radius: 50%;
            display: grid;
            place-items: center;
            background: rgba(18, 20, 26, 0.86);
            border: 1.5px solid rgba(255, 255, 255, 0.9);
            color: #ffffff;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.45);
          }
        }
      }
    }
  }

  .toolbarRow {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;

    .compareActions {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      .el-button { margin: 0; }
    }

    .modifiedPill {
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 11px;
      color: var(--el-color-primary);
      background: var(--el-color-primary-light-9);
      border: 1px solid var(--el-color-primary-light-7);
      font-variant-numeric: tabular-nums;
    }

    .histogramBox {
      position: relative;
      width: 168px;
      height: 44px;
      border-radius: 8px;
      background: color-mix(in srgb, #0b0d12 88%, var(--el-fill-color-dark));
      border: 1px solid var(--el-border-color-light);
      overflow: hidden;
      flex-shrink: 0;

      .histogramCanvas {
        display: block;
        width: 100%;
        height: 100%;
      }

      .histogramTag {
        position: absolute;
        top: 3px;
        right: 5px;
        font-size: 9px;
        letter-spacing: 0.04em;
        color: rgba(244, 244, 245, 0.55);
        pointer-events: none;
      }
    }
  }

  .sectionHeader {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 8px;

    .sectionTitle {
      font-size: 12px;
      font-weight: 600;
      color: var(--el-text-color-secondary);
    }

    .resetHint {
      font-size: 11px;
      color: var(--el-text-color-placeholder);
    }
  }

  .segmentedTabs {
    display: inline-flex;
    gap: 2px;
    padding: 2px;
    border-radius: 8px;
    background: var(--el-fill-color-light);
    border: 1px solid var(--el-border-color-lighter);

    button {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px 10px;
      border: 0;
      border-radius: 6px;
      background: transparent;
      color: var(--el-text-color-secondary);
      font-size: 12px;
      cursor: pointer;
      transition: background 140ms ease, color 140ms ease;

      &:hover { color: var(--el-text-color-primary); }
      &.active {
        background: var(--el-bg-color-overlay);
        color: var(--el-color-primary);
        font-weight: 500;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
      }
      &.hasMatch:not(.active)::after {
        content: "";
        width: 5px;
        height: 5px;
        border-radius: 50%;
        background: var(--el-color-primary);
      }
      .tabCount {
        font-style: normal;
        font-size: 10px;
        line-height: 14px;
        padding: 0 4px;
        border-radius: 999px;
        background: var(--el-color-primary-light-9);
        color: var(--el-color-primary);
        font-variant-numeric: tabular-nums;
      }
    }
  }

  .presetSection {
    padding: 10px;
    border-radius: 10px;
    background: var(--el-fill-color-extra-light);
    border: 1px solid var(--el-border-color-lighter);

    .colorPresets {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .presetChip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 10px 5px 7px;
      border: 1px solid var(--el-border-color-light);
      border-radius: 8px;
      background: var(--el-bg-color-overlay);
      color: var(--el-text-color-regular);
      font-size: 12px;
      cursor: pointer;
      transition: border-color 140ms ease, background 140ms ease, color 140ms ease;

      &:hover {
        border-color: var(--el-color-primary-light-5);
        color: var(--el-text-color-primary);
      }
      &.active {
        border-color: var(--el-color-primary);
        background: var(--el-color-primary-light-9);
        color: var(--el-color-primary);
        font-weight: 500;
      }

      .presetSwatch {
        width: 12px;
        height: 12px;
        border-radius: 4px;
        border: 1px solid rgba(255, 255, 255, 0.2);
        flex-shrink: 0;
      }
    }
  }

  .fineSection {
    padding: 10px 12px 6px;
    border-radius: 10px;
    background: var(--el-fill-color-extra-light);
    border: 1px solid var(--el-border-color-lighter);

    .colorControls {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr));
      gap: 4px 22px;

      .colorControl {
        min-width: 0;
        padding: 2px 4px;
        border-radius: 6px;
        user-select: none;

        .controlHead {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          font-size: 12px;
          color: var(--el-text-color-regular);
        }

        .controlLabel {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          min-width: 0;
        }

        .modDot {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: var(--el-color-primary);
          flex-shrink: 0;
        }

        output {
          color: var(--el-text-color-secondary);
          font-size: 11px;
          font-variant-numeric: tabular-nums;
        }

        &.modified {
          .controlLabel { color: var(--el-text-color-primary); }
          output { color: var(--el-color-primary); font-weight: 500; }
        }

        :deep(.el-slider) {
          height: 24px;
          --el-slider-height: 4px;
          --el-slider-button-size: 12px;
        }

        &.hasGradient {
          :deep(.el-slider__runway) { background: var(--trackGradient); }
          :deep(.el-slider__bar) { background: transparent; }
        }
      }
    }
  }
}
</style>
