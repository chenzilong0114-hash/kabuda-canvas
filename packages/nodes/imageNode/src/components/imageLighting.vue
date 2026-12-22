<template>
  <teleport :to="target ?? 'body'" :disabled="!target">
    <section v-show="!!target" class="lightingPanel nodrag nopan nowheel" aria-label="调整光线" @pointerdown.stop @mousedown.stop @dblclick.stop @wheel.stop @keydown.stop>
      <header class="panelHeader">
        <div><icon-sun :size="18" /><strong>调整光线</strong></div>
        <el-button :icon="IconX" text :disabled="generating" aria-label="关闭" @click="emit('close')" />
      </header>
      <div class="lightingWorkspace">
        <div class="stageColumn">
          <imageLightingStage
            v-if="target"
            v-model:azimuth="settings.azimuth"
            v-model:elevation="settings.elevation"
            v-model:rimAzimuth="settings.rimAzimuth"
            v-model:rimElevation="settings.rimElevation"
            :src="src"
            :brightness="settings.brightness"
            :lightColor="settings.lightColor"
            :rimLight="settings.rimLight"
            :rimBrightness="settings.rimBrightness"
            :rimColor="settings.rimColor"
            :ambient="settings.ambient"
            :hardness="settings.hardness"
            :activeLight="activeLight"
            :disabled="busy"
            @selectLight="selectLight"
            @aspectRatio="sourceRatio = $event" />
          <div class="directionButtons" role="group" :aria-label="`${activeLightLabel}方向`">
            <button v-for="direction in directions" :key="direction.label" type="button" :disabled="busy" :aria-pressed="activeAzimuth === direction.azimuth && activeElevation === direction.elevation" @click="setDirection(direction)">{{ direction.label }}</button>
          </div>
        </div>
        <div class="parameterColumn">
          <div class="lightSelector" role="group" aria-label="编辑光源">
            <button type="button" :aria-pressed="activeLight === 'key'" :disabled="busy" @click="selectLight('key')">主光源</button>
            <button type="button" :aria-pressed="activeLight === 'rim'" :disabled="busy" @click="selectLight('rim')">轮廓光源</button>
          </div>
          <label class="rangeControl"><span>水平角 <b>{{ Math.round(activeAzimuth) }}°</b></span><input v-model.number="activeAzimuth" type="range" min="-180" max="180" :disabled="busy" :aria-label="`${activeLightLabel}水平角`" /></label>
          <label class="rangeControl"><span>俯仰角 <b>{{ Math.round(activeElevation) }}°</b></span><input v-model.number="activeElevation" type="range" min="-90" max="90" :disabled="busy" :aria-label="`${activeLightLabel}俯仰角`" /></label>
          <label class="rangeControl"><span>光照强度 <b>{{ activeBrightness }}%</b></span><input v-model.number="activeBrightness" type="range" min="0" max="100" :disabled="busy" :aria-label="`${activeLightLabel}亮度`" /></label>
          <div class="colorBlock">
            <div class="colorControl">
              <span>光线色彩</span>
              <div>
                <input type="color" :value="activeColor" :disabled="busy" :aria-label="`${activeLightLabel}颜色`" @input="activeColor = ($event.target as HTMLInputElement).value.toLowerCase()" />
                <el-button text size="small" :disabled="busy || activeColor.toLowerCase() === '#ffffff'" @click="activeColor = '#ffffff'">{{ activeColor.toLowerCase() === '#ffffff' ? '白光' : '还原' }}</el-button>
              </div>
            </div>
            <div class="kelvinSwatches" role="group" aria-label="色温快捷选择">
              <button
                v-for="swatch in lightingKelvinSwatches"
                :key="swatch.kelvin"
                type="button"
                class="kelvinChip"
                :class="{ active: activeColor.toLowerCase() === swatch.color }"
                :disabled="busy"
                :title="translate(swatch.label)"
                :aria-label="translate(swatch.label)"
                :aria-pressed="activeColor.toLowerCase() === swatch.color"
                @click="activeColor = swatch.color">
                <i :style="{ background: swatch.color }" aria-hidden="true" />
                <span>{{ swatch.kelvin }}</span>
              </button>
            </div>
          </div>
          <div class="switchControl"><span>启用轮廓光</span><el-switch v-model="settings.rimLight" :disabled="busy" aria-label="轮廓光" /></div>
        </div>
      </div>

      <div class="studioSection">
        <div class="studioRow">
          <div class="hardnessGroup">
            <span class="fieldLabel">光质软硬</span>
            <div class="segmentedControl" role="group" aria-label="光质软硬">
              <button
                v-for="option in lightingHardnessOptions"
                :key="option.value"
                type="button"
                :disabled="busy"
                :title="translate(option.desc)"
                :aria-pressed="settings.hardness === option.value"
                @click="settings.hardness = option.value">
                {{ translate(option.label) }}
              </button>
            </div>
          </div>
          <label class="rangeControl ambientControl">
            <span>环境补光（光比） <b>{{ Math.round(settings.ambient) }}%</b></span>
            <input v-model.number="settings.ambient" type="range" min="0" max="100" :disabled="busy" aria-label="环境补光（光比）" />
          </label>
        </div>
        <div class="gradeRow">
          <span class="fieldLabel">电影色调倾向</span>
          <div class="gradeChips" role="group" aria-label="电影色调倾向">
            <button
              v-for="option in lightingColorGradeOptions"
              :key="option.value || 'none'"
              type="button"
              :class="{ active: settings.colorGrade === option.value }"
              :disabled="busy"
              :aria-pressed="settings.colorGrade === option.value"
              @click="settings.colorGrade = option.value">
              {{ translate(option.label) }}
            </button>
          </div>
        </div>
      </div>

      <div class="presetSection">
        <div class="presetHeader">
          <span class="sectionLabel">光影预设</span>
          <div class="categoryTabs" role="tablist" aria-label="光影预设分类">
            <button type="button" role="tab" :aria-selected="activeCategory === 'all'" :class="{ active: activeCategory === 'all' }" @click="activeCategory = 'all'">全部</button>
            <button
              v-for="category in lightingPresetCategories"
              :key="category.id"
              type="button"
              role="tab"
              :aria-selected="activeCategory === category.id"
              :class="{ active: activeCategory === category.id }"
              @click="activeCategory = category.id">
              {{ translate(category.tabLabel) }}
            </button>
          </div>
        </div>
        <div class="presetGrid" role="group" aria-label="光影预设">
          <button v-for="preset in visiblePresets" :key="preset.id" type="button" :class="{ active: settings.preset === preset.id }" :disabled="busy" :aria-pressed="settings.preset === preset.id" @click="selectPreset(preset)">{{ translate(preset.label) }}</button>
        </div>
      </div>
      <div class="smartSection">
        <div class="switchControl"><span>智能模式</span><el-switch v-model="settings.smartMode" :disabled="busy" aria-label="智能模式" /></div>
        <el-input v-if="settings.smartMode" v-model="settings.smartDesc" type="textarea" :autosize="{ minRows: 2, maxRows: 5 }" :disabled="busy" placeholder="描述你想要的光影、氛围或局部细节…" aria-label="智能打光描述" />
      </div>
      <imageVariationGenerator v-model:generating="generating" :settings="settings" :source="source" :aspectRatio="sourceRatio" :prompt="buildLightingPrompt(settings)" :disabled="disabled" label="调整光线" @generated="emit('close')" />
    </section>
  </teleport>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useNode } from "@vue-flow/core";
import { ElButton, ElInput, ElSwitch } from "element-plus";
import { IconSun, IconX } from "@tabler/icons-vue";
import { translate } from "@toonflow/i18n/vue";
import type { NodeMediaValue } from "@toonflow/nodes-scaffold/runtime";
import {
  buildLightingPrompt,
  lightingColorGradeOptions,
  lightingHardnessOptions,
  lightingKelvinSwatches,
  lightingPresetCategories,
  lightingPresets,
  readLightingSettings,
  type LightingPresetCategoryId,
  type LightingSettings,
} from "../imageLighting";
import imageLightingStage from "./imageLightingStage.vue";
import imageVariationGenerator from "./imageVariationGenerator.vue";

const props = defineProps<{ src: string; source?: NodeMediaValue; target?: HTMLElement; disabled?: boolean }>();
const emit = defineEmits<{ close: [] }>();
const { node } = useNode();
node.data.lighting = readLightingSettings(node.data.lighting);
const settings = computed(() => node.data.lighting as LightingSettings);
const activeLight = ref<"key" | "rim">("key");
const activeCategory = ref<"all" | LightingPresetCategoryId>("all");
const activeLightLabel = computed(() => activeLight.value === "key" ? "主光" : "轮廓光");
const activeAzimuth = computed({ get: () => activeLight.value === "key" ? settings.value.azimuth : settings.value.rimAzimuth, set: value => { settings.value[activeLight.value === "key" ? "azimuth" : "rimAzimuth"] = value; } });
const activeElevation = computed({ get: () => activeLight.value === "key" ? settings.value.elevation : settings.value.rimElevation, set: value => { settings.value[activeLight.value === "key" ? "elevation" : "rimElevation"] = value; } });
const activeBrightness = computed({ get: () => activeLight.value === "key" ? settings.value.brightness : settings.value.rimBrightness, set: value => { settings.value[activeLight.value === "key" ? "brightness" : "rimBrightness"] = value; } });
const activeColor = computed({ get: () => activeLight.value === "key" ? settings.value.lightColor : settings.value.rimColor, set: value => { settings.value[activeLight.value === "key" ? "lightColor" : "rimColor"] = value.toLowerCase(); } });
const generating = ref(false);
const busy = computed(() => props.disabled || generating.value);
const sourceRatio = ref(0);
const visiblePresets = computed(() =>
  activeCategory.value === "all"
    ? lightingPresets
    : lightingPresets.filter(preset => preset.category === activeCategory.value),
);
const directions = [
  { label: "前光", azimuth: 0, elevation: 0 }, { label: "左光", azimuth: -90, elevation: 0 },
  { label: "右光", azimuth: 90, elevation: 0 }, { label: "背光", azimuth: -180, elevation: 0 },
  { label: "顶光", azimuth: 0, elevation: 90 }, { label: "底光", azimuth: 0, elevation: -90 },
];

watch(() => settings.value.rimLight, enabled => { if (!enabled) activeLight.value = "key"; });
watch(() => {
  const preset = lightingPresets.find(item => item.id === settings.value.preset);
  return !preset || Object.entries(preset.settings).every(([key, value]) => {
    const current = settings.value[key as keyof LightingSettings];
    if (typeof current === "string" && typeof value === "string") return current.toLowerCase() === value.toLowerCase();
    return current === value;
  });
}, matches => { if (!matches) settings.value.preset = ""; }, { immediate: true });
defineExpose({ generating });

function setDirection(direction: typeof directions[number]) {
  activeAzimuth.value = direction.azimuth;
  activeElevation.value = direction.elevation;
}

function selectLight(value: "key" | "rim") {
  if (busy.value) return;
  if (value === "rim") settings.value.rimLight = true;
  activeLight.value = value;
}

function selectPreset(preset: typeof lightingPresets[number]) {
  if (settings.value.preset === preset.id) { settings.value.preset = ""; return; }
  Object.assign(settings.value, preset.settings, { preset: preset.id });
}
</script>

<style scoped lang="scss">
.lightingPanel {
  padding: 14px;
  border: 1px solid var(--el-border-color-light);
  border-radius: 14px;
  background: var(--el-bg-color-overlay);
  color: var(--el-text-color-primary);
  box-shadow: var(--el-box-shadow-light);
  font-size: 12px;

  .panelHeader {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10px;
    > div { display: flex; align-items: center; gap: 8px; }
    strong { font-size: 14px; }
    span { margin-left: 4px; color: var(--el-text-color-secondary); }
    .el-button { width: 26px; height: 26px; padding: 0; }
  }

  .rangeControl {
    display: grid;
    gap: 8px;
    span { display: flex; justify-content: space-between; }
    b { color: var(--el-text-color-secondary); font-weight: 500; font-variant-numeric: tabular-nums; }
    input { width: 100%; margin: 0; accent-color: var(--el-color-primary); cursor: pointer; }
  }

  .lightingWorkspace {
    display: grid;
    grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);
    gap: 16px;
    .stageColumn {
      min-width: 0;
      .directionButtons {
        display: flex;
        gap: 4px;
        margin-top: 8px;
        button { flex: 1; padding: 5px 0; font-size: 11px; border: 1px solid var(--el-border-color-lighter); border-radius: 6px; background: var(--el-fill-color-light); color: inherit; cursor: pointer; }
        button[aria-pressed="true"] { border-color: var(--el-color-primary); color: var(--el-color-primary); background: var(--el-color-primary-light-9); }
        button:disabled { opacity: .5; cursor: default; }
      }
    }
    .parameterColumn {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 9px;
      padding: 2px;
      .lightSelector {
        display: flex; gap: 4px; padding: 3px; border-radius: 8px; background: var(--el-fill-color-light);
        button { flex: 1; padding: 5px 3px; border: 0; border-radius: 5px; color: var(--el-text-color-secondary); background: transparent; font: inherit; cursor: pointer; }
        button[aria-pressed="true"] { color: var(--el-color-primary); background: var(--el-bg-color-overlay); box-shadow: 0 1px 3px #0001; }
        button:disabled { opacity: .5; cursor: default; }
      }
      .colorBlock {
        display: grid;
        gap: 6px;
      }
      .colorControl {
        display: flex; align-items: center; justify-content: space-between;
        > div { display: flex; align-items: center; gap: 4px; }
        input { width: 26px; height: 26px; padding: 2px; border: 1px solid var(--el-border-color); border-radius: 7px; background: transparent; cursor: pointer; }
      }
      .kelvinSwatches {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 4px;
        .kelvinChip {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          padding: 3px 4px;
          border: 1px solid var(--el-border-color-lighter);
          border-radius: 6px;
          background: var(--el-fill-color-light);
          color: var(--el-text-color-secondary);
          font-size: 10px;
          font-variant-numeric: tabular-nums;
          cursor: pointer;
          i {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            border: 1px solid rgba(15, 23, 42, 0.2);
            flex-shrink: 0;
          }
          &:hover { color: var(--el-text-color-primary); border-color: var(--el-border-color); }
          &.active { border-color: var(--el-color-primary); background: var(--el-color-primary-light-9); color: var(--el-color-primary); }
          &:disabled { opacity: .5; cursor: default; }
        }
      }
    }
  }

  .studioSection {
    margin-top: 12px;
    padding: 10px;
    border-radius: 10px;
    background: var(--el-fill-color-extra-light);
    border: 1px solid var(--el-border-color-lighter);
    display: grid;
    gap: 10px;

    .fieldLabel {
      display: block;
      color: var(--el-text-color-secondary);
      font-size: 11px;
      margin-bottom: 5px;
    }

    .studioRow {
      display: grid;
      grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
      gap: 14px;
      align-items: center;
    }

    .segmentedControl {
      display: flex;
      gap: 3px;
      padding: 2px;
      border-radius: 8px;
      background: var(--el-fill-color-light);
      button {
        flex: 1;
        padding: 5px 4px;
        border: 0;
        border-radius: 6px;
        background: transparent;
        color: var(--el-text-color-secondary);
        font-size: 11px;
        cursor: pointer;
        &[aria-pressed="true"] {
          background: var(--el-bg-color-overlay);
          color: var(--el-color-primary);
          font-weight: 500;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }
        &:disabled { opacity: .5; cursor: default; }
      }
    }

    .ambientControl {
      gap: 7px;
      span { font-size: 11px; color: var(--el-text-color-secondary); }
    }

    .gradeChips {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
      button {
        padding: 4px 8px;
        border: 1px solid var(--el-border-color-lighter);
        border-radius: 6px;
        background: var(--el-bg-color-overlay);
        color: var(--el-text-color-regular);
        font-size: 11px;
        cursor: pointer;
        &:hover { border-color: var(--el-color-primary-light-5); color: var(--el-text-color-primary); }
        &.active { border-color: var(--el-color-primary); background: var(--el-color-primary-light-9); color: var(--el-color-primary); font-weight: 500; }
        &:disabled { opacity: .5; cursor: default; }
      }
    }
  }

  .switchControl { display: flex; align-items: center; justify-content: space-between; }

  .presetSection {
    margin-top: 12px;
    .presetHeader {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .sectionLabel { color: var(--el-text-color-secondary); }
    .categoryTabs {
      display: inline-flex;
      gap: 2px;
      padding: 2px;
      border-radius: 7px;
      background: var(--el-fill-color-light);
      button {
        padding: 3px 8px;
        border: 0;
        border-radius: 5px;
        background: transparent;
        color: var(--el-text-color-secondary);
        font-size: 11px;
        cursor: pointer;
        &:hover { color: var(--el-text-color-primary); }
        &.active {
          background: var(--el-bg-color-overlay);
          color: var(--el-color-primary);
          font-weight: 500;
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
        }
      }
    }
    .presetGrid {
      display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-top: 8px;
      button {
        padding: 6px 4px;
        border: 1px solid var(--el-border-color-lighter);
        border-radius: 7px;
        color: var(--el-text-color-regular);
        background: var(--el-fill-color-light);
        cursor: pointer;
        font-size: 11px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      button.active { border-color: var(--el-color-primary); color: var(--el-color-primary); background: var(--el-color-primary-light-9); font-weight: 500; }
      button:disabled { opacity: .5; cursor: default; }
    }
  }
  .smartSection {
    margin-top: 10px;
    .el-textarea { margin-top: 6px; }
  }
}
</style>
