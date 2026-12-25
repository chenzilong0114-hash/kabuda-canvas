<template>
  <section class="walletPanel" aria-label="余额充值与卡密兑换" :aria-busy="loading">
    <section class="balanceCard" aria-label="可用余额">
      <div class="balanceInfo">
        <span class="balanceLabel">当前可用余额（人民币实结 · 卡密自动折算）</span>
        <strong class="balanceAmount">{{ formatPoints(balance) }}</strong>
      </div>
      <div class="balanceActions">
        <el-button size="small" round :icon="IconReceipt" @click="refresh">刷新流水</el-button>
        <el-button tag="a" size="small" round type="primary" :icon="IconShoppingBag" href="https://wzyp.cn/shop/VU18KPD5" target="_blank" rel="noopener noreferrer">
          购买充值卡
        </el-button>
        <el-button tag="a" size="small" round plain :icon="IconExternalLink" href="https://czl88api.top/" target="_blank" rel="noopener noreferrer">
          网页控制台
        </el-button>
      </div>
    </section>

    <a class="shopBanner" href="https://wzyp.cn/shop/VU18KPD5" target="_blank" rel="noopener noreferrer">
      <div class="shopHeader">
        <strong>前往官方充值站自动购卡（支付即发卡密 · 自动按人民币入账）</strong>
        <span class="shopAction">立即购卡 ↗</span>
      </div>
      <div class="tierGrid">
        <div class="tierItem"><strong>¥10</strong><span>对应 100 积分卡</span></div>
        <div class="tierItem"><strong>¥50</strong><span>对应 500 积分卡</span></div>
        <div class="tierItem"><strong>¥100</strong><span>对应 1000 积分卡</span></div>
        <div class="tierItem"><strong>¥500</strong><span>对应 5000 积分卡</span></div>
      </div>
    </a>

    <section class="redeemCard" aria-labelledby="redeemTitle">
      <h3 id="redeemTitle">卡密秒充入账</h3>
      <p class="redeemDesc">粘贴在官方充值站获取的 32 位兑换码，核销后实时折算为人民币余额并同步至画布（视频/生图/推理通用，失败任务 100% 自动全额退费）。</p>
      <el-form class="exchangeForm" :disabled="exchanging" @submit.prevent="exchangeCode">
        <el-input v-model="code" autocomplete="off" clearable placeholder="在此粘贴 32 位充值兑换卡密…" aria-label="兑换码" />
        <el-button nativeType="submit" type="primary" round :loading="exchanging" :disabled="!code.trim() || exchanging">立即兑换入账</el-button>
      </el-form>
      <el-alert v-if="exchangeError" class="exchangeError" :title="exchangeError" type="error" :closable="false" showIcon />
    </section>

    <section class="ordersCard" aria-labelledby="ordersTitle">
      <div class="ordersHeader">
        <h3 id="ordersTitle">近期充值兑换记录</h3>
      </div>
      <el-alert v-if="ordersError" :title="ordersError" type="error" :closable="false" showIcon />
      <el-table v-loading="ordersLoading" :data="orders" rowKey="id" emptyText="暂无充值记录" size="small">
        <el-table-column label="项目" minWidth="180">
          <template #default="{ row }">
            <strong>{{ row.name }}</strong>
          </template>
        </el-table-column>
        <el-table-column label="到账金额" width="140">
          <template #default="{ row }">
            <span class="orderAmount">+{{ formatPoints(row.amount) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="时间" width="170">
          <template #default="{ row }">
            <time>{{ formatTime(row.createdAt) }}</time>
          </template>
        </el-table-column>
      </el-table>
    </section>
  </section>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from "vue";
import { ElMessage } from "element-plus";
import { IconExternalLink, IconReceipt, IconShoppingBag } from "@tabler/icons-vue";
import type { WalletOrder, WalletOrdersPage } from "@toonflow/server/channel";
import http from "@/lib/http";

const props = defineProps<{ visible: boolean; token: string; balance?: number }>();
const loading = defineModel<boolean>("loading", { default: false });
const emit = defineEmits<{ balanceChanged: [] }>();

const code = ref("");
const exchanging = ref(false);
const exchangeError = ref("");
const orders = ref<WalletOrder[]>([]);
const ordersLoading = ref(false);
const ordersError = ref("");
const pointsFormat = new Intl.NumberFormat("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const timeFormat = new Intl.DateTimeFormat("zh-CN", { dateStyle: "short", timeStyle: "medium" });
let activeController: AbortController | undefined;

function formatPoints(value?: number) {
  return typeof value === "number" && Number.isFinite(value) ? `¥${pointsFormat.format(value)}` : "¥0.00";
}

function formatTime(timestamp: number) {
  return timestamp > 0 ? timeFormat.format(new Date(timestamp)) : "—";
}

async function refresh() {
  activeController?.abort();
  ordersError.value = "";
  const token = props.token;
  if (!props.visible || !token) return;
  const controller = new AbortController();
  activeController = controller;
  ordersLoading.value = true;
  loading.value = true;
  try {
    const result = await http<WalletOrdersPage>({
      method: "POST",
      url: "/api/channel/wallet/getOrders",
      signal: controller.signal,
      headers: { Authorization: `Bearer ${token}` },
      data: { page: 1, limit: 20 },
    });
    if (!controller.signal.aborted && props.token === token) {
      orders.value = result.list;
    }
  } catch (error) {
    if (!controller.signal.aborted) {
      ordersError.value = error instanceof Error ? error.message : "读取充值记录失败";
    }
  } finally {
    if (activeController === controller) {
      ordersLoading.value = false;
      loading.value = false;
    }
  }
}

async function exchangeCode() {
  const clean = code.value.trim();
  const token = props.token;
  if (!clean || exchanging.value || !token) return;
  exchanging.value = true;
  loading.value = true;
  exchangeError.value = "";
  try {
    await http({
      method: "POST",
      url: "/api/channel/wallet/exchange",
      headers: { Authorization: `Bearer ${token}` },
      data: { code: clean },
    });
    code.value = "";
    ElMessage.success("充值卡兑换成功，余额已实时同步至画布");
    emit("balanceChanged");
    await refresh();
  } catch (error) {
    exchangeError.value = error instanceof Error ? error.message : "卡密核销失败，请检查后重试";
  } finally {
    exchanging.value = false;
    loading.value = ordersLoading.value;
  }
}

watch([() => props.visible, () => props.token], ([isVisible, token]) => {
  activeController?.abort();
  exchangeError.value = "";
  if (isVisible && token) void refresh();
}, { immediate: true });

onBeforeUnmount(() => {
  activeController?.abort();
  loading.value = false;
});

defineExpose({ refresh });
</script>

<style lang="scss" scoped>
.walletPanel {
  display: grid;
  gap: 16px;
  min-width: 0;

  .balanceCard {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 20px 22px;
    border: 1px solid color-mix(in srgb, var(--el-color-primary) 22%, var(--el-border-color-light));
    border-radius: 22px;
    background: linear-gradient(
      140deg,
      color-mix(in srgb, var(--el-color-primary) 9%, var(--el-bg-color-overlay)) 0%,
      var(--el-bg-color-overlay) 100%
    );

    .balanceInfo {
      display: grid;
      gap: 4px;

      .balanceLabel { color: var(--el-text-color-secondary); font-size: 13px; }
      .balanceAmount { font-size: 30px; font-weight: 700; font-variant-numeric: tabular-nums; color: var(--el-text-color-primary); letter-spacing: -0.02em; }
    }

    .balanceActions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
  }

  .shopBanner {
    display: grid;
    gap: 12px;
    padding: 16px 18px;
    border-radius: 20px;
    border: 1px solid color-mix(in srgb, var(--el-color-primary) 28%, transparent);
    background: color-mix(in srgb, var(--el-color-primary) 8%, var(--el-bg-color-overlay));
    text-decoration: none;
    color: inherit;
    transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1), border-color 200ms ease;

    &:hover {
      transform: translateY(-2px);
      border-color: color-mix(in srgb, var(--el-color-primary) 55%, transparent);
    }

    .shopHeader {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;

      strong { font-size: 14px; color: var(--el-color-primary); }
      .shopAction {
        padding: 3px 10px;
        border-radius: 999px;
        background: var(--el-color-primary);
        color: #fff;
        font-size: 12px;
        font-weight: 600;
      }
    }

    .tierGrid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 8px;

      .tierItem {
        display: grid;
        gap: 2px;
        padding: 8px;
        border-radius: 14px;
        background: var(--el-bg-color-overlay);
        border: 1px solid var(--el-border-color-lighter);
        text-align: center;

        strong { font-size: 13px; color: var(--el-text-color-primary); }
        span { font-size: 11px; color: var(--el-text-color-secondary); }
      }
    }
  }

  .redeemCard,
  .ordersCard {
    padding: 18px 20px;
    border: 1px solid var(--el-border-color-light);
    border-radius: 22px;
    background: var(--el-bg-color-overlay);

    h3 { margin: 0 0 6px; font-size: 15px; font-weight: 600; }
    .redeemDesc { margin: 0 0 12px; color: var(--el-text-color-secondary); font-size: 13px; line-height: 1.6; }
    .exchangeForm { display: flex; gap: 10px; }
    .exchangeError { margin-top: 10px; }
    .orderAmount { color: var(--el-color-success); font-weight: 600; font-variant-numeric: tabular-nums; }
  }
}
</style>
