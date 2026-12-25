<template>
  <el-dialog v-model="visible" title="按我的产品改写" width="min(960px, calc(100vw - 32px))" alignCenter appendToBody destroyOnClose :closeOnClickModal="false">
    <div class="scriptDialog nodrag nopan nowheel" @pointerdown.stop @mousedown.stop @dblclick.stop @keydown.stop>
      <p class="hint">学原片的卖货顺序和节奏，画面和台词按你的产品重写。适合口播、种草、讲痛点的片子。</p>
      <p v-if="result.beat" class="warning">这条是卡点快剪，主要靠画面吸引人，更适合用「换成我的」。</p>
      <div class="inputs">
        <label><span>我的产品</span>
          <el-input v-model="product" type="textarea" :rows="5" maxlength="3000" :disabled="busy" placeholder="是什么、卖给谁、有哪些卖点、价格和优惠。没写的功效和数据不会编进脚本。" /></label>
        <label><span>原片台词 <small>可选，写上会学得更准</small></span>
          <el-input v-model="spokenText" type="textarea" :rows="5" maxlength="6000" :disabled="busy" placeholder="粘贴原片的口播，或点下面自动识别" @input="emit('clearSpoken')" />
          <el-button v-if="result.audio" class="transcribe" text size="small" :loading="transcribing" :disabled="busy && !transcribing" @click="emit('transcribe')">自动识别台词</el-button></label>
      </div>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <template v-if="script">
        <section v-if="script.formula" class="formula"><strong>原片的套路</strong><p>{{ script.formula }}</p></section>
        <el-scrollbar maxHeight="36vh">
          <table>
            <thead><tr><th>镜头</th><th>作用</th><th>画面</th><th>动作</th><th>台词</th></tr></thead>
            <tbody>
              <tr v-for="shot in script.shots" :key="shot.index">
                <td>{{ shot.index }}<small>{{ seconds(shot.index) }} 秒</small></td>
                <td>{{ shot.role }}</td>
                <td v-for="field in fields" :key="field"><el-input v-model="shot[field]" type="textarea" autosize :disabled="busy" :aria-label="`镜头 ${shot.index} ${field === 'picture' ? '画面' : field === 'action' ? '动作' : '台词'}`" /></td>
              </tr>
            </tbody>
          </table>
        </el-scrollbar>
      </template>
    </div>
    <template #footer>
      <div class="footer">
        <span class="hint">{{ busy && step ? step : script ? '可以直接在表里改，改好再搭。' : '按所选语言模型的用量收费，第一次会先看一遍每个镜头。' }}</span>
        <el-select v-model="model" class="modelSelect" filterable :disabled="busy" placeholder="选择语言模型" aria-label="写脚本的语言模型" noDataText="请先在设置中添加模型">
          <el-option v-for="item in models" :key="item.key" :value="item.key" :label="item.label"><span class="option">{{ item.label }}<el-tag v-if="item.recommended" size="small">推荐</el-tag></span></el-option>
        </el-select>
        <el-button :disabled="busy || !models.some(item => item.key === model) || !product.trim()" :loading="busy && !transcribing" @click="emit('write')">{{ script ? '重新写' : '写脚本' }}</el-button>
        <el-button type="primary" :disabled="busy || !script" @click="emit('build')">搭到画布</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ElButton, ElDialog, ElInput, ElOption, ElScrollbar, ElSelect, ElTag } from "element-plus";
import type { AnalysisResult } from "./videoAnalysis";
import type { RewrittenScript } from "./script";

const props = defineProps<{ result: AnalysisResult; busy: boolean; transcribing: boolean; step?: string; error?: string; models: { key: string; label: string; recommended: boolean }[] }>();
const emit = defineEmits<{ write: []; build: []; transcribe: []; clearSpoken: [] }>();
const visible = defineModel<boolean>({ required: true });
const product = defineModel<string>("product", { required: true });
const spokenText = defineModel<string>("spokenText", { required: true });
const script = defineModel<RewrittenScript | undefined>("script");
const model = defineModel<string>("model", { required: true });
const fields = ["picture", "action", "line"] as const;
function seconds(index: number) {
  const scene = props.result.scenes.find(item => item.index === index);
  return scene ? (scene.end - scene.start).toFixed(1) : "—";
}
</script>

<style scoped lang="scss">
.scriptDialog {
  display: grid;
  gap: 14px;
  p { margin: 0; line-height: 1.7; }
  .inputs {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
    label { display: grid; align-content: start; gap: 6px; > span { font-weight: 600; } small { color: var(--el-text-color-secondary); font-weight: 400; } }
    .transcribe { justify-self: start; }
    @media (max-width: 640px) { grid-template-columns: 1fr; }
  }
  .formula { padding: 10px 12px; border-radius: 8px; background: var(--el-fill-color-light); font-size: 13px; }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
    th { padding: 6px 8px; color: var(--el-text-color-secondary); font-weight: 500; text-align: left; white-space: nowrap; }
    td { padding: 6px 8px; border-top: 1px solid var(--el-border-color-lighter); vertical-align: top; line-height: 1.7; }
    td:first-child { white-space: nowrap; small { display: block; color: var(--el-text-color-secondary); } }
    td:nth-child(2) { white-space: nowrap; }
    td:nth-child(3) { width: 42%; }
  }
  .warning { color: var(--el-color-warning); }
  .error { color: var(--el-color-danger); white-space: pre-line; }
}
.hint { color: var(--el-text-color-secondary); font-size: 12px; line-height: 1.6; }
.option { display: flex; align-items: center; gap: 8px; }
.footer { display: flex; align-items: center; gap: 12px; .modelSelect { width: 220px; text-align: left; } .hint { margin-right: auto; text-align: left; } .el-button { margin: 0; } }
</style>
