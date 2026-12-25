<template>
  <section class="motionReference nodrag nopan" aria-label="动作参考" @pointerdown.stop @dblclick.stop>
    <header>
      <icon-walk :size="16" aria-hidden="true" />
      <strong>动作参考</strong>
      <span class="status" :class="status" role="status">{{ statusText }}</span>
    </header>
    <ul v-if="motion.issues.value.length" class="issues">
      <li v-for="item in motion.issues.value" :key="item.text" :class="item.level">
        <span>{{ item.text }}</span>
        <span class="advice">{{ item.advice }}</span>
      </li>
    </ul>
    <div v-if="motion.images.value.length" class="roles">
      <label v-for="item in motion.images.value" :key="item.key" :title="item.label">
        <span>参考 {{ item.number }}</span>
        <el-select :modelValue="item.role" size="small" :disabled="disabled" :aria-label="`参考 ${item.number} 的用途`" @update:modelValue="motion.setRole(item.key, $event)">
          <el-option v-for="role in motionRoles" :key="role" :value="role" :label="translate(roleLabels[role])" />
        </el-select>
      </label>
    </div>
    <details class="notes">
      <summary>
        <span>自动写明每份素材的用途</span>
        <span class="more">查看</span>
        <el-switch v-model="motion.notesEnabled.value" size="small" :disabled="disabled" aria-label="自动写明每份素材的用途" @click.stop />
      </summary>
      <p :class="{ disabledNotes: !motion.notesEnabled.value }">{{ motion.notes.value.replace(/\{\{ref (\d+)\}\}/g, (_, number) => `参考 ${number}`) }}</p>
    </details>
    <p class="hint">动作由参考视频决定，提示词只写外观、材质和光线。</p>
  </section>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { ElOption, ElSelect, ElSwitch } from "element-plus";
import { IconWalk } from "@tabler/icons-vue";
import { markMessages, t, translate } from "@toonflow/i18n/vue";
import { motionRoles, type MotionReference } from "../useMotionReference";

const { motion } = defineProps<{ motion: MotionReference; disabled?: boolean }>();
const roleLabels = markMessages({ person: "人物", product: "产品", scene: "场景", style: "风格" });
const status = computed(() => motion.checking.value ? "checking" : motion.blocking.value.length ? "fail" : motion.issues.value.length ? "warn" : "pass");
const statusText = computed(() => ({
  checking: t`检查中`,
  fail: t`不建议直接生成`,
  warn: t`${motion.issues.value.length} 处可以改进`,
  pass: t`可以生成`,
})[status.value]);
</script>

<style scoped lang="scss">
.motionReference {
  display: grid;
  gap: 10px;
  margin: 10px 0;
  padding: 10px 12px;
  border-radius: var(--el-border-radius-base);
  background: var(--el-fill-color-light);
  font-size: 12px;
  line-height: 1.6;

  header {
    display: flex;
    align-items: center;
    gap: 6px;
    .status {
      margin-left: auto;
      color: var(--el-text-color-secondary);
      &.fail { color: var(--el-color-danger); }
      &.warn { color: var(--el-color-warning); }
      &.pass { color: var(--el-color-success); }
    }
  }
  .issues {
    display: grid;
    gap: 6px;
    max-height: 132px;
    margin: 0;
    padding: 0;
    overflow-y: auto;
    list-style: none;
    li {
      padding-left: 8px;
      border-left: 2px solid var(--el-color-warning);
      &.fail { border-color: var(--el-color-danger); }
    }
    .advice { color: var(--el-text-color-secondary); }
  }
  .roles {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 14px;
    label { display: inline-flex; align-items: center; gap: 6px; }
    .el-select { width: 76px; }
  }
  .notes {
    summary {
      display: flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      .more { color: var(--el-color-primary); }
      .el-switch { margin-left: auto; }
    }
    p { max-height: 120px; margin: 6px 0 0; overflow-y: auto; color: var(--el-text-color-secondary); white-space: pre-wrap; }
    .disabledNotes { opacity: .45; }
  }
  .hint { margin: 0; color: var(--el-text-color-secondary); }
}
</style>
