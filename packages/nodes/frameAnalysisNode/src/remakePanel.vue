<template>
  <section class="remakePanel" aria-label="拉帧复刻">
    <p v-if="progress.emptySlots.length" class="notice">先在画布上的{{ progress.emptySlots.map(name => `「${name}」`).join('') }}里放图，再开始出图。</p>
    <div v-for="stage in stages" :key="stage.key" class="stage">
      <span class="stageName">{{ stage.key === 'image' ? '出图' : '出视频' }}</span>
      <span class="count">{{ stage.done }}/{{ stage.total }}</span>
      <modelSelect :modelValue="selected[stage.key] ? models[stage.key] : ''" :empty="!options[stage.key].length" class="modelSelect" size="small" filterable :disabled="disabled || !!running" placeholder="选择模型"
        :aria-label="stage.key === 'image' ? '出图模型' : '出视频模型'" noDataText="请先在设置中添加模型" @update:modelValue="emit('selectModel', stage.key, $event)" @visibleChange="(open: boolean) => open && emit('loadModels')">
        <template #label="{ label }"><modelLabel :label="label" :providerId="selected[stage.key]?.providerId" :modelId="selected[stage.key]?.modelId" /></template>
        <el-option v-for="item in options[stage.key]" :key="getNodeModelKey(item)" :value="getNodeModelKey(item)" :label="item.label">
          <span class="option"><modelLabel :label="item.label" :providerId="item.providerId" :modelId="item.modelId" /><el-tag v-if="item.modelId === recommended[stage.key]" size="small">推荐</el-tag></span>
        </el-option>
      </modelSelect>
      <template v-if="running === stage.key"><el-button size="small" @click="emit('stop')">停止</el-button></template>
      <template v-else>
        <el-button size="small" :disabled="disabled || !!running || !selected[stage.key] || stage.done === stage.total" @click="emit('generate', stage.key, true)">先试 1 个</el-button>
        <el-button size="small" type="primary" plain :disabled="disabled || !!running || !selected[stage.key] || stage.done === stage.total" @click="emit('generate', stage.key, false)">全部生成</el-button>
      </template>
    </div>
    <ul v-if="failures.length" class="failures" role="alert"><li v-for="item in failures" :key="item">{{ item }}</li></ul>
    <div class="stage">
      <span class="stageName">合成</span>
      <el-checkbox v-model="sound" size="small" :disabled="disabled">用原片声音</el-checkbox>
      <span v-if="sound" class="hint">原片音乐可能有版权，发布前请确认</span>
      <el-button class="compose" size="small" type="primary" :disabled="disabled || !!running || !progress.images.done" @click="emit('compose')">按原片节奏合成</el-button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { ElButton, ElCheckbox, ElOption, ElTag } from "element-plus";
import { getNodeModelKey, type NodeMediaModel } from "@toonflow/nodes-scaffold/runtime";
import modelLabel from "@toonflow/node-shared/modelLabel";
import modelSelect from "@toonflow/node-shared/modelSelect";
import type { RemakeStage } from "./remake";

type Count = { done: number; total: number };
const props = defineProps<{
  progress: { images: Count; videos: Count; emptySlots: string[] };
  options: Record<RemakeStage, NodeMediaModel[]>;
  models: Record<RemakeStage, string>;
  selected: Record<RemakeStage, NodeMediaModel | undefined>;
  recommended: Record<RemakeStage, string>;
  running?: RemakeStage;
  failures: string[];
  disabled?: boolean;
}>();
const emit = defineEmits<{ selectModel: [stage: RemakeStage, key: string]; loadModels: []; generate: [stage: RemakeStage, trial: boolean]; stop: []; compose: [] }>();
const sound = defineModel<boolean>("sound", { required: true });
const stages = computed(() => [
  { key: "image" as const, ...props.progress.images },
  ...(props.progress.videos.total ? [{ key: "video" as const, ...props.progress.videos }] : []),
]);
</script>

<style scoped lang="scss">
.remakePanel {
  display: grid;
  gap: 10px;
  margin: 4px 0 12px;
  padding: 10px 12px;
  border-radius: var(--el-border-radius-base);
  background: var(--el-fill-color-light);
  font-size: 12px;
  .notice { margin: 0; color: var(--el-color-warning); line-height: 1.6; }
  .stage {
    display: flex;
    align-items: center;
    gap: 10px;
    .el-button { margin: 0; }
    .stageName { width: 40px; font-weight: 600; }
    .count { width: 40px; color: var(--el-text-color-secondary); font-variant-numeric: tabular-nums; }
    .modelSelect { flex: 1; min-width: 0; }
    .el-checkbox { margin-right: 0; }
    .compose { margin-left: auto; }
  }
  .hint { color: var(--el-text-color-secondary); }
  .failures { max-height: 84px; margin: 0; padding: 0; overflow-y: auto; color: var(--el-color-danger); line-height: 1.6; list-style: none; }
}
.option { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
</style>
