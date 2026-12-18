<template>
  <template v-for="button in buttons" :key="button">
    <el-tooltip v-if="button === 'add'" content="添加节点" :placement="placement" :showArrow="false" :hideAfter="0" :enterable="false" :triggerKeys="[]">
      <el-button class="toolButton addNodeButton" :class="{ sideAddButton: placement === 'right' }" :disabled="!ready" aria-label="添加节点" aria-haspopup="menu" @click="emit('add')">
        <icon-plus :size="18" aria-hidden="true" />
      </el-button>
    </el-tooltip>
    <el-tooltip v-else-if="button === 'pointer'" :content="toolHint" :placement="placement" :showArrow="false" :hideAfter="0" :enterable="false" :triggerKeys="[]">
      <el-button class="toolButton" text :type="selectedTool === 'move' ? 'default' : 'primary'" :aria-label="toolHint" @click="selectedTool = currentTool.next">
        <component :is="currentTool.icon" :size="18" aria-hidden="true" />
      </el-button>
    </el-tooltip>
    <el-tooltip v-else-if="button === 'search'" content="搜索节点" :placement="placement" :showArrow="false" :hideAfter="0" :enterable="false" :triggerKeys="[]">
      <el-button class="toolButton" text :disabled="!ready" aria-label="搜索节点" @click="emit('search')">
        <icon-search :size="18" aria-hidden="true" />
      </el-button>
    </el-tooltip>
    <el-tooltip v-else-if="button === 'assets' && hasCanvas && currentUser?.role !== 'user'" :content="assetsVisible ? '关闭素材库' : '打开素材库'" :placement="placement" :showArrow="false" :hideAfter="0" :enterable="false" :triggerKeys="[]">
      <el-button class="toolButton" text :type="assetsVisible ? 'primary' : 'default'" :aria-pressed="assetsVisible" aria-label="素材库" @click="assetsVisible = !assetsVisible">
        <icon-folders :size="18" aria-hidden="true" />
      </el-button>
    </el-tooltip>
    <el-tooltip v-else-if="button === 'help'" content="指南与算力控制台" :placement="placement" :showArrow="false" :hideAfter="0" :enterable="false" :triggerKeys="[]" :disabled="helpVisible">
      <span class="toolTrigger">
        <el-popover v-model:visible="helpVisible" trigger="click" :placement="`${placement}-end`" width="max-content" popperClass="canvasToolPopover">
          <template #reference>
            <el-button class="toolButton" text aria-label="帮助"><icon-help :size="18" /></el-button>
          </template>
          <div class="helpMenu">
            <el-button text :icon="IconBook" @click="openGuide">一致性制图指南</el-button>
            <el-button tag="a" text :icon="IconExternalLink" href="https://39.96.211.22/" target="_blank" rel="noopener noreferrer" @click="helpVisible = false">
              Kabuda AI 控制台
            </el-button>
          </div>
        </el-popover>
      </span>
    </el-tooltip>
  </template>
  <el-dialog v-if="hasHelp" v-model="guideVisible" title="Kabuda AI 专业做图与一致性检查工作流" width="min(520px, calc(100vw - 32px))" alignCenter appendToBody>
    <div class="guideContent">
      <div class="guideStep">
        <strong>1. 锁定基准锚点图</strong>
        <p>导入或使用 <code>banana-3</code>（纳米香蕉 3 · 8K）生成角色三视图、商品原图或画风参考，作为整张画布的「基准锚点」。</p>
      </div>
      <div class="guideStep">
        <strong>2. 多图参考与精修能力</strong>
        <p>在「图片生成」节点连接基准图：<code>banana-3</code> 支持最多 14 图锁脸与画风，<code>gpt-image-2.6-sunburst-特价</code> 支持 0.9 积分/张 4K 语义改图，节点顶部自带涂抹重画、3D 调光、3D 更换视角与分格切图。</p>
      </div>
      <div class="guideStep">
        <strong>3. 多维视觉一致性检查与一键修复</strong>
        <p>添加「一致性检查」节点，将基准图连入「基准设定输入」、生成图连入「待检图片输入」，选用 <code>gem-4-hydrogen</code> 或 <code>gpt-6.3-astra</code> 进行五维量化打分，未达标图片可一键派生带修复 Prompt 的重绘节点。</p>
      </div>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { markMessages, translate } from "@toonflow/i18n/vue";
import { computed, ref, watch } from "vue";
import { IconPointer, IconHandStop, IconMarquee2, IconPlus, IconSearch, IconFolders, IconHelp, IconBook, IconExternalLink } from "@tabler/icons-vue";
import { touchScreen } from "@/lib/platform";
import { currentUser } from "@/stores/multiTenant";

export type CanvasToolButton = "add" | "pointer" | "search" | "assets" | "help";
export type CanvasPointerTool = "move" | "hand" | "select";
const props = withDefaults(defineProps<{
  buttons: readonly CanvasToolButton[];
  placement?: "top" | "right" | "bottom";
  ready?: boolean;
  hasCanvas?: boolean;
}>(), { placement: "top" });
const emit = defineEmits<{ add: []; search: [] }>();
const selectedTool = defineModel<CanvasPointerTool>("selectedTool", { default: "move" });
const assetsVisible = defineModel<boolean>("assetsVisible", { default: false });
const canvasTools = markMessages({
  move: { label: "移动", icon: IconPointer, next: "hand" },
  hand: { label: "抓手工具", icon: IconHandStop, next: touchScreen ? "select" : "move" },
  select: { label: "框选与多选", icon: IconMarquee2, next: "move" },
} as const);
const currentTool = computed(() => canvasTools[selectedTool.value]);
const toolHint = computed(() => `${translate(currentTool.value.label)} → ${translate(canvasTools[currentTool.value.next].label)}`);

const hasHelp = computed(() => props.buttons.includes("help"));
const helpVisible = ref(false);
const guideVisible = ref(false);
watch(hasHelp, visible => {
  if (visible) return;
  helpVisible.value = false;
  guideVisible.value = false;
});

function openGuide() {
  helpVisible.value = false;
  guideVisible.value = true;
}
</script>

<style scoped lang="scss">
.toolButton.el-button {
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  margin: 0;
  padding: 0;

  &.addNodeButton {
    margin-right: 6px;
    color: var(--el-bg-color);
    background: var(--el-text-color-primary);
    border-color: transparent;

    &.sideAddButton { margin: 0 0 6px; }
    &:hover { opacity: 0.85; }
    &.is-disabled { opacity: 0.45; }
  }

  @media (any-pointer: coarse) {
    width: 36px;
    height: 36px;
  }
}

.toolTrigger { display: inline-flex; }

.helpMenu {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.guideContent {
  display: flex;
  flex-direction: column;
  gap: 14px;

  .guideStep {
    padding: 12px 14px;
    border-radius: var(--ui-radius);
    background: var(--el-fill-color-light);

    strong {
      display: block;
      margin-bottom: 4px;
      font-size: 14px;
      color: var(--el-text-color-primary);
    }

    p {
      margin: 0;
      color: var(--el-text-color-regular);
      font-size: 13px;
      line-height: 1.65;
    }

    code {
      padding: 1px 5px;
      border-radius: 4px;
      background: var(--el-fill-color-darker);
      color: var(--el-color-primary);
      font-size: 12px;
    }
  }
}
</style>
