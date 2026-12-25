<template>
  <el-dialog v-model="visible" title="换成我的" width="min(880px, calc(100vw - 32px))" alignCenter appendToBody destroyOnClose>
    <div class="remakePlan nodrag nopan nowheel" @pointerdown.stop @mousedown.stop @dblclick.stop @keydown.stop>
      <fieldset>
        <legend>要换什么</legend>
        <el-checkbox v-model="replace.person">人物</el-checkbox>
        <el-checkbox v-model="replace.product">产品</el-checkbox>
        <el-checkbox v-model="replace.scene">场景</el-checkbox>
        <span class="hint">搭好后在画布上各放一张图，这次选的镜头共用。有几套穿搭就分几次搭，每次只选同一套的镜头。</span>
      </fieldset>
      <div class="ways" role="radiogroup" aria-label="做法">
        <button v-for="way in ways" :key="way.key" type="button" role="radio" :aria-checked="current === way.key" @click="apply(way.key)">
          <strong>{{ way.key === 'full' ? '全部真动' : '省钱' }}<span class="price">{{ prices[way.key] }}</span></strong>
          <span>{{ way.key === 'full' ? '每个镜头都用视频模型生成，动作最自然。' : `短于 ${stillSeconds} 秒的镜头只出图，合成时加轻微缩放。` }}</span>
          <span class="hint">{{ chosen.length }} 张图片，{{ way.count }} 条视频</span>
        </button>
      </div>
      <div class="shotHeading">
        <strong>选镜头</strong>
        <span class="hint">每个镜头也可以单独改成视频或图片。</span>
        <el-button text size="small" @click="toggleAll">{{ chosen.length === result.scenes.length ? '全不选' : '全选' }}</el-button>
      </div>
      <el-scrollbar maxHeight="38vh">
        <div class="shots">
          <div v-for="scene in result.scenes" :key="scene.index" class="shot" :class="{ off: !shots[scene.index].on }">
            <button type="button" class="thumbnail" :aria-pressed="shots[scene.index].on" :aria-label="`选择镜头 ${scene.index}`" @click="shots[scene.index].on = !shots[scene.index].on">
              <mediaChoicePreview v-if="scene.image" :media="{ url: scene.image, mimeType: 'image/jpeg' }" :name="`镜头 ${scene.index}`" />
              <icon-check v-if="shots[scene.index].on" class="mark" :size="14" stroke="3" aria-hidden="true" />
              <span v-if="built.includes(scene.index)" class="builtMark" title="再选会用新的一套替换">已搭</span>
            </button>
            <div class="shotInfo">
              <span>{{ scene.index }} · {{ (scene.end - scene.start).toFixed(1) }} 秒</span>
              <el-switch v-model="shots[scene.index].video" size="small" :disabled="!shots[scene.index].on" inlinePrompt activeText="视频" inactiveText="图片" :aria-label="`镜头 ${scene.index} 生成视频`" />
            </div>
          </div>
        </div>
      </el-scrollbar>
    </div>
    <template #footer>
      <div class="planFooter">
        <span class="hint">{{ prices.basis || '这一步只搭流程，不花钱。' }}</span>
        <el-button @click="visible = false">取消</el-button>
        <el-button type="primary" :disabled="!chosen.length" @click="submit">搭到画布</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, reactive, watch } from "vue";
import { ElButton, ElCheckbox, ElDialog, ElScrollbar, ElSwitch } from "element-plus";
import { IconCheck } from "@tabler/icons-vue";
import mediaChoicePreview from "@toonflow/node-shared/mediaChoicePreview";
import type { AnalysisResult } from "./videoAnalysis";
import { remakeSlots, stillSeconds, type RemakePlan } from "./remake";

export type PlanQuote = { total?: string; basis?: string };
const props = defineProps<{ result: AnalysisResult; built: number[]; quote: (shots: { seconds: number; video: boolean }[]) => Promise<PlanQuote> }>();
const emit = defineEmits<{ build: [plan: RemakePlan] }>();
const visible = defineModel<boolean>({ required: true });
type Way = "full" | "saving";
const replace = reactive({ person: true, product: true, scene: false });
const shots = reactive<Record<number, { on: boolean; video: boolean }>>({});
const wantsVideo = (way: Way, seconds: number) => way === "full" || seconds >= stillSeconds;
function reset() {
  for (const key of Object.keys(shots)) delete shots[Number(key)];
  // 已经搭过的镜头默认不再选，接着搭剩下的。
  const rest = props.result.scenes.some(scene => !props.built.includes(scene.index));
  for (const scene of props.result.scenes) shots[scene.index] = { on: !rest || !props.built.includes(scene.index), video: true };
}
reset();
watch([() => props.result.manifest, visible], reset);
const chosen = computed(() => props.result.scenes.filter(scene => shots[scene.index]?.on));
const ways = computed(() => (["full", "saving"] as const).map(key => ({ key, count: chosen.value.filter(scene => wantsVideo(key, scene.end - scene.start)).length })));
const current = computed(() => (["full", "saving"] as const).find(way => chosen.value.every(scene => shots[scene.index].video === wantsVideo(way, scene.end - scene.start))));
function apply(way: Way) {
  for (const scene of props.result.scenes) shots[scene.index].video = wantsVideo(way, scene.end - scene.start);
}
const prices = reactive<{ full: string; saving: string; basis: string }>({ full: "", saving: "", basis: "" });
let revision = 0;
// 选镜头时连续变化，停下来再估价；估不出价格就只显示数量。
watch([visible, () => chosen.value.map(scene => scene.index).join()], async ([open], _previous, onCleanup) => {
  const own = ++revision;
  if (!open || !chosen.value.length) return void Object.assign(prices, { full: "", saving: "", basis: "" });
  const timer = setTimeout(async () => {
    const plans = (["full", "saving"] as const).map(way => props.quote(chosen.value.map(scene => ({ seconds: scene.end - scene.start, video: wantsVideo(way, scene.end - scene.start) }))));
    const [full, saving] = await Promise.all(plans).catch((): PlanQuote[] => [{}, {}]);
    if (own === revision) Object.assign(prices, { full: full.total ? `约 ${full.total}` : "", saving: saving.total ? `约 ${saving.total}` : "", basis: full.basis ?? "" });
  }, 300);
  onCleanup(() => clearTimeout(timer));
}, { immediate: true });
function toggleAll() {
  const on = chosen.value.length !== props.result.scenes.length;
  for (const scene of props.result.scenes) shots[scene.index].on = on;
}
function submit() {
  emit("build", { replace: remakeSlots.filter(slot => replace[slot]), shots: chosen.value.map(scene => ({ index: scene.index, video: shots[scene.index].video })) });
  visible.value = false;
}
</script>

<style scoped lang="scss">
.remakePlan {
  display: grid;
  gap: 16px;
  fieldset {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 20px;
    margin: 0;
    padding: 0;
    border: 0;
    legend { float: left; margin-right: 20px; font-weight: 600; }
    .el-checkbox { margin-right: 0; }
    .hint { flex-basis: 100%; }
  }
  .ways {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    button {
      display: grid;
      gap: 4px;
      padding: 12px 14px;
      border: 1px solid var(--el-border-color);
      border-radius: 10px;
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: 13px;
      line-height: 1.6;
      text-align: left;
      cursor: pointer;
      &[aria-checked="true"] { border-color: var(--el-color-primary); background: var(--el-color-primary-light-9); }
      &:focus-visible { outline: 2px solid var(--el-color-primary); outline-offset: 2px; }
      strong { display: flex; justify-content: space-between; font-size: 14px; }
      .price { font-variant-numeric: tabular-nums; }
    }
    @media (max-width: 560px) { grid-template-columns: 1fr; }
  }
  .shotHeading { display: flex; align-items: center; gap: 12px; .el-button { margin-left: auto; } }
  .shots { display: grid; grid-template-columns: repeat(auto-fill, minmax(108px, 1fr)); gap: 12px; padding: 2px; }
  .shot {
    display: grid;
    gap: 6px;
    &.off { opacity: .45; }
    .thumbnail {
      position: relative;
      height: 132px;
      padding: 0;
      overflow: hidden;
      border: 2px solid transparent;
      border-radius: 8px;
      background: var(--el-fill-color-light);
      cursor: pointer;
      &[aria-pressed="true"] { border-color: var(--el-color-primary); }
      &:focus-visible { outline: 2px solid var(--el-color-primary); outline-offset: 2px; }
      > :first-child { width: 100%; height: 100%; pointer-events: none; }
      .mark { position: absolute; top: 5px; right: 5px; box-sizing: content-box; padding: 2px; border-radius: 50%; background: var(--el-color-primary); color: white; }
      .builtMark { position: absolute; left: 5px; bottom: 5px; padding: 1px 6px; border-radius: 4px; background: rgb(0 0 0 / 65%); color: white; font-size: 11px; }
    }
    .shotInfo { display: flex; align-items: center; justify-content: space-between; font-size: 12px; font-variant-numeric: tabular-nums; }
  }
}
.hint { color: var(--el-text-color-secondary); font-size: 12px; line-height: 1.6; }
.planFooter { display: flex; align-items: center; gap: 12px; .hint { margin-right: auto; text-align: left; } .el-button { margin: 0; } }
</style>
