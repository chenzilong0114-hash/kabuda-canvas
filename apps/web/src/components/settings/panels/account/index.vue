<template>
  <div class="accountPanel">
    <div v-if="account" class="overview" :aria-busy="overviewLoading">
      <section class="profileCard" aria-label="当前账户">
        <div class="profileIcon"><img :src="logoUrl" alt="Kabuda AI" /></div>
        <div class="profileInfo">
          <h3>{{ account.nickname || "Kabuda AI 账号" }}</h3>
          <p v-if="account.contact">{{ account.contact }}</p>
        </div>
        <div class="profileActions">
          <el-button tag="a" href="https://wzyp.cn/shop/VU18KPD5" target="_blank" rel="noopener noreferrer" text type="primary" :icon="IconCreditCard">购买充值卡</el-button>
          <el-button tag="a" href="https://39.96.211.22/" target="_blank" rel="noopener noreferrer" text type="primary" :icon="IconExternalLink">Kabuda 控制台</el-button>
          <el-button text :icon="IconRefresh" :loading="overviewLoading" :disabled="loggingOut" @click="refreshAccount">刷新同步</el-button>
          <el-button text type="danger" :icon="IconLogout" :loading="loggingOut" @click="logout">退出连接</el-button>
        </div>
      </section>

      <div class="accountTabs">
        <el-segmented v-model="accountTab" class="tabSwitch" :options="accountOptions" ariaLabel="账号页面" />
        <div v-show="accountTab === 'overview'" class="overviewContent">
          <el-alert v-if="overviewError" :title="overviewError" type="error" :closable="false" showIcon />

          <div class="summaryGrid">
            <section class="summaryCard" aria-label="可用余额">
              <div class="summaryLabel"><span>可用余额（人民币）</span><icon-wallet :size="20" aria-hidden="true" /></div>
              <strong>{{ formatMoney(previewData?.totalPoints) }}</strong>
              <el-button class="rechargeButton" type="primary" round :icon="IconCreditCard" @click="accountTab = 'wallet'">购卡 / 兑换充值</el-button>
            </section>
            <section class="summaryCard" aria-label="已激活模型">
              <div class="summaryLabel"><span>已同步全明星模型</span><icon-sparkles :size="20" aria-hidden="true" /></div>
              <strong>52 款</strong>
              <el-button class="rechargeButton" plain round @click="accountTab = 'models'">21视频 · 8生图 · 4音频 · 19推理</el-button>
            </section>
            <section class="summaryCard" aria-label="累计消费金额">
              <div class="summaryLabel"><span>累计消费金额</span><icon-chart-bar :size="20" aria-hidden="true" /></div>
              <strong>{{ formatMoney(previewData?.totalConsumption) }}</strong>
            </section>
          </div>

          <section class="usageCard" aria-labelledby="usageTitle">
            <h3 id="usageTitle">今日调用概览</h3>
            <dl class="usageMetrics">
              <div>
                <dt>API 请求次数</dt>
                <dd>{{ usageStatistics?.summary.totalRequests ?? 0 }}</dd>
              </div>
              <div>
                <dt>今日消费金额</dt>
                <dd>{{ formatMoney(usageStatistics?.summary.totalAmount ?? 0) }}</dd>
              </div>
            </dl>
            <div class="chartHeader">
              <span>按模型统计消费金额（人民币 ¥）</span>
            </div>
            <accountChart
              kind="bar"
              :dates="usageStatistics?.dates ?? []"
              :series="usageStatistics?.series ?? []"
              label="按模型统计消费金额"
              :loading="usageLoading" />
          </section>

          <section class="trendCard" aria-labelledby="trendTitle">
            <h3 id="trendTitle">算力消耗趋势（最近 14 天）</h3>
            <accountChart kind="line" :dates="trendData.dates" :series="trendData.series" label="最近14天的余额消耗趋势" :loading="previewLoading" />
          </section>
        </div>
        <wallet
          ref="walletPanel"
          v-show="accountTab === 'wallet'"
          v-model:loading="walletLoading"
          :visible="visible !== false && accountTab === 'wallet'"
          :token="accountToken"
          :balance="previewData?.totalPoints"
          @balanceChanged="refreshPreview" />
        <taskRecords
          ref="records"
          v-show="accountTab === 'taskRecords'"
          v-model:loading="recordsLoading"
          :visible="visible !== false && accountTab === 'taskRecords'"
          :token="accountToken" />
        <subAccounts
          ref="subAccountsPanel"
          v-show="accountTab === 'subAccounts'"
          v-model:loading="subAccountsLoading"
          :visible="visible !== false && accountTab === 'subAccounts'"
          :token="accountToken" />
        <modelCatalog
          ref="catalog"
          v-show="accountTab === 'models'"
          v-model:loading="modelsLoading"
          :visible="visible !== false && accountTab === 'models'"
          :token="accountToken" />
      </div>
    </div>

    <section v-else class="authSection" aria-label="连接 Kabuda AI">
      <div class="authContent">
        <header class="authHeader">
          <div class="authLogo"><img :src="logoUrl" alt="Kabuda AI" /></div>
          <div class="authInfo">
            <h3>连接 Kabuda AI 算力枢纽</h3>
            <p>同步 21 款全明星视频（含即梦 2.6 / 2.6 Flash）、8 款旗舰生图、4 款音频音乐与 19 款多模态推理模型（共 52 款 · 人民币明码实结 · DeepSeek V4 官方 5 折）</p>
          </div>
          <el-segmented v-model="authTab" class="authTabs" :options="authOptions" :disabled="submitting" block aria-label="连接方式" />
        </header>

        <el-form v-if="authTab === 'apikey'" class="authForm singleColumn" labelPosition="top" :disabled="submitting" @submit.prevent="submitKeyLogin">
          <el-form-item label="Kabuda AI 专属密钥（sk-...）">
            <el-input v-model="keyForm.apiKey" type="password" showPassword autocomplete="off" placeholder="粘贴在 https://39.96.211.22 复制的 sk-... 密钥" />
          </el-form-item>
          <div class="authActions">
            <el-link href="https://39.96.211.22/" target="_blank" rel="noopener noreferrer" type="primary">
              前往控制台获取密钥<icon-external-link :size="13" aria-hidden="true" />
            </el-link>
            <el-button class="submitButton" type="primary" nativeType="submit" :loading="submitting" :disabled="!keyReady">一键绑定并加载全模型</el-button>
          </div>
        </el-form>

        <el-form v-else-if="authTab === 'login'" class="authForm" labelPosition="top" :disabled="submitting" @submit.prevent="submitLogin">
          <el-form-item label="Kabuda AI 用户名">
            <el-input v-model="loginForm.account" autocomplete="username" placeholder="请输入 Kabuda AI 账号用户名" />
          </el-form-item>
          <el-form-item label="登录密码">
            <el-input v-model="loginForm.password" type="password" autocomplete="current-password" showPassword placeholder="请输入密码（支持自动签发画布密钥）" />
          </el-form-item>
          <div class="authActions fullSpan">
            <el-link href="https://39.96.211.22/" target="_blank" rel="noopener noreferrer" type="primary">
              打开网页版控制台<icon-external-link :size="13" aria-hidden="true" />
            </el-link>
            <el-button class="submitButton" type="primary" nativeType="submit" :loading="submitting" :disabled="!loginReady">登录并同步全模型</el-button>
          </div>
        </el-form>

        <el-form v-else class="authForm" labelPosition="top" :disabled="submitting" @submit.prevent="submitRegister">
          <el-form-item label="用户名">
            <el-input v-model="registerForm.userName" autocomplete="username" placeholder="设置登录用户名" />
          </el-form-item>
          <el-form-item label="邮箱（选填）">
            <el-input v-model="registerForm.email" autocomplete="email" placeholder="选填，用于账号标识" />
          </el-form-item>
          <el-form-item label="密码（至少 6 位）">
            <el-input v-model="registerForm.password" type="password" autocomplete="new-password" showPassword placeholder="请输入密码" />
          </el-form-item>
          <el-form-item label="确认密码" :error="registerForm.confirmPassword && registerForm.confirmPassword !== registerForm.password ? '两次输入的密码不一致' : ''">
            <el-input v-model="registerForm.confirmPassword" type="password" autocomplete="new-password" showPassword placeholder="请再次输入密码" />
          </el-form-item>
          <div class="authActions fullSpan">
            <span class="registerTip">注册后自动生成默认专属 sk-... 密钥并直连画布</span>
            <el-button class="submitButton" type="primary" nativeType="submit" :loading="submitting" :disabled="!registerReady">注册账号</el-button>
          </div>
        </el-form>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, watch } from "vue";
import { ElMessage } from "element-plus";
import { translate } from "@toonflow/i18n/vue";
import { IconChartBar, IconCreditCard, IconExternalLink, IconLogout, IconRefresh, IconSparkles, IconWallet } from "@tabler/icons-vue";
import logoUrl from "@toonflow/assets/logo.svg";
import type { Login, PreviewData, UsageStatistics } from "@toonflow/server/channel";
import http from "@/lib/http";
import { refreshToonflowProvider, saveSettings, settings, toonflowProviderError, toonflowProviderLoading } from "@/stores/settings";
import accountChart from "./accountChart.vue";
import modelCatalog from "./modelCatalog.vue";
import taskRecords from "./taskRecords.vue";
import wallet from "./wallet.vue";
import subAccounts from "./subAccounts.vue";

type AccountData = {
  nickname: string;
  contact?: string;
};

const props = withDefaults(defineProps<{ visible?: boolean }>(), { visible: true });
const emit = defineEmits<{ loggedIn: [] }>();
const account = computed<AccountData | null>(() => {
  const saved = settings.value.toonflowAccount as Partial<Login> | null | undefined;
  if (!saved || typeof saved.token !== "string" || !saved.token.trim()
    || typeof saved.info?.userName !== "string" || typeof saved.info.phone !== "string") return null;
  return { nickname: saved.info.userName, contact: saved.info.phone };
});
const accountToken = computed(() => {
  const saved = settings.value.toonflowAccount as Partial<Login> | null | undefined;
  return account.value && typeof saved?.token === "string" ? saved.token.trim() : "";
});
const accountTab = ref("overview");
const catalog = ref<InstanceType<typeof modelCatalog>>();
const modelsLoading = ref(false);
const records = ref<InstanceType<typeof taskRecords>>();
const recordsLoading = ref(false);
const walletPanel = ref<InstanceType<typeof wallet>>();
const walletLoading = ref(false);
const subAccountsPanel = ref<InstanceType<typeof subAccounts>>();
const subAccountsLoading = ref(false);
const accountOptions = [
  { label: "算力总览", value: "overview" },
  { label: "兑换充值", value: "wallet" },
  { label: "消费账单", value: "taskRecords" },
  { label: "API 密钥", value: "subAccounts" },
  { label: "全部模型", value: "models" },
];
const previewData = ref<PreviewData>();
const usageStatistics = ref<UsageStatistics>();
const previewLoading = ref(false);
const usageLoading = ref(false);
const overviewLoading = computed(() => previewLoading.value || usageLoading.value || toonflowProviderLoading.value || modelsLoading.value || recordsLoading.value || walletLoading.value || subAccountsLoading.value);
const previewError = ref("");
const usageError = ref("");
const overviewError = computed(() => [...new Set([previewError.value, usageError.value, toonflowProviderError.value].filter(Boolean))].join("；"));
const trendData = computed(() => {
  const daily = [...(previewData.value?.daily ?? [])].sort((left, right) => left.date.localeCompare(right.date));
  return { dates: daily.map(item => item.date), series: [{ name: translate("消费金额"), data: daily.map(item => item.total) }] };
});
let previewRequest: AbortController | undefined;
let usageRequest: AbortController | undefined;

const authTab = ref<"login" | "apikey" | "register">("login");
const authOptions = [
  { label: "账号登录", value: "login" },
  { label: "密钥直连", value: "apikey" },
  { label: "注册", value: "register" },
];
const loginForm = reactive({ account: "", password: "" });
const keyForm = reactive({ apiKey: "" });
const registerForm = reactive({ userName: "", email: "", password: "", confirmPassword: "" });
const submitting = ref(false);
const loggingOut = ref(false);
let authRequest: AbortController | undefined;

const loginReady = computed(() => !!loginForm.account.trim() && !!loginForm.password && !submitting.value);
const keyReady = computed(() => keyForm.apiKey.trim().length >= 12 && !submitting.value);
const registerReady = computed(() => !!registerForm.userName.trim() && registerForm.password.length >= 6
  && registerForm.password === registerForm.confirmPassword && !submitting.value);
const pointsFormat = new Intl.NumberFormat("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function formatMoney(value?: number) {
  return typeof value === "number" && Number.isFinite(value) ? `¥${pointsFormat.format(value)}` : "¥0.00";
}

function loadError(error: unknown, fallback: string) {
  if (error instanceof Error && "status" in error && error.status === 401) return translate("连接凭证已失效，请重新登录");
  return error instanceof Error ? error.message : fallback;
}

async function refreshPreview() {
  previewRequest?.abort();
  previewData.value = undefined;
  previewError.value = "";
  previewLoading.value = false;
  const token = accountToken.value;
  if (props.visible === false || !token) return;
  const request = new AbortController();
  previewRequest = request;
  previewLoading.value = true;
  try {
    const result = await http<PreviewData>({
      method: "GET", url: "/api/channel/account/getPreviewData", signal: request.signal,
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!request.signal.aborted && accountToken.value === token) previewData.value = result;
  } catch (error) {
    if (!request.signal.aborted) previewError.value = loadError(error, translate("加载余额失败，请刷新重试"));
  } finally {
    if (previewRequest === request) previewLoading.value = false;
  }
}

async function refreshUsage() {
  usageRequest?.abort();
  usageStatistics.value = undefined;
  usageError.value = "";
  usageLoading.value = false;
  const token = accountToken.value;
  if (props.visible === false || !token) return;
  const request = new AbortController();
  usageRequest = request;
  usageLoading.value = true;
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const finish = new Date(start);
  finish.setHours(23, 59, 59, 999);
  try {
    const result = await http<UsageStatistics>({
      method: "POST", url: "/api/channel/account/getUsageStatistics", signal: request.signal,
      headers: { Authorization: `Bearer ${token}` },
      data: { startTime: start.getTime(), finishTime: finish.getTime(), groupBy: "model" },
    });
    if (!request.signal.aborted && accountToken.value === token) usageStatistics.value = result;
  } catch (error) {
    if (!request.signal.aborted) usageError.value = loadError(error, translate("加载用量失败，请刷新重试"));
  } finally {
    if (usageRequest === request) usageLoading.value = false;
  }
}

function refreshOverview() {
  void refreshPreview();
  void refreshUsage();
}

function refreshAccount() {
  refreshOverview();
  void refreshToonflowProvider();
  if (accountTab.value === "models") void catalog.value?.refresh();
  if (accountTab.value === "taskRecords") void records.value?.refresh();
  if (accountTab.value === "wallet") void walletPanel.value?.refresh();
  if (accountTab.value === "subAccounts") void subAccountsPanel.value?.refresh();
}

async function performLogin(userName: string, password: string) {
  const request = new AbortController();
  authRequest = request;
  submitting.value = true;
  try {
    const result = await http<Login>({
      method: "POST",
      url: "/api/channel/user/login",
      signal: request.signal,
      data: { userName, password, captcha: "kabuda", originalCaptcha: "kabuda" },
    });
    const saved = await saveSettings(() => request.signal.aborted ? undefined : { toonflowAccount: result });
    if (saved && !request.signal.aborted) {
      await refreshToonflowProvider();
      ElMessage.success("已连接 Kabuda AI 并同步全部 52 款模型");
      emit("loggedIn");
    }
  } catch (error) {
    if (!request.signal.aborted) {
      ElMessage.error(error instanceof Error ? error.message : "连接 Kabuda AI 失败");
    }
  } finally {
    if (authRequest === request) submitting.value = false;
  }
}

async function submitLogin() {
  if (!loginReady.value || props.visible === false) return;
  await performLogin(loginForm.account.trim(), loginForm.password);
}

async function submitKeyLogin() {
  if (!keyReady.value || props.visible === false) return;
  await performLogin("__apikey__", keyForm.apiKey.trim());
}

async function submitRegister() {
  if (!registerReady.value || props.visible === false) return;
  const request = new AbortController();
  authRequest = request;
  submitting.value = true;
  const createdName = registerForm.userName.trim();
  const createdPassword = registerForm.password;
  try {
    await http({
      method: "POST",
      url: "/api/channel/user/register",
      signal: request.signal,
      data: {
        userName: createdName,
        phone: registerForm.email.trim(),
        password: createdPassword,
        verificationCode: "kabuda",
      },
    });
    if (request.signal.aborted) return;
    clearForms();
    loginForm.account = createdName;
    loginForm.password = createdPassword;
    authTab.value = "login";
    ElMessage.success("Kabuda AI 账号注册成功，正在自动登录…");
    await performLogin(createdName, createdPassword);
  } catch (error) {
    if (!request.signal.aborted) ElMessage.error(error instanceof Error ? error.message : "注册失败");
  } finally {
    if (authRequest === request) submitting.value = false;
  }
}

async function logout() {
  if (loggingOut.value) return;
  loggingOut.value = true;
  try {
    await saveSettings(() => ({ toonflowAccount: null }));
    ElMessage.success("已断开当前账号连接");
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : "退出失败");
  } finally {
    loggingOut.value = false;
  }
}

function clearForms() {
  Object.assign(loginForm, { account: "", password: "" });
  Object.assign(keyForm, { apiKey: "" });
  Object.assign(registerForm, { userName: "", email: "", password: "", confirmPassword: "" });
}

watch([() => props.visible, account], ([visible, currentAccount]) => {
  if (visible === false || currentAccount) {
    clearForms();
    authTab.value = "login";
  }
  if (visible === false) {
    authRequest?.abort();
    submitting.value = false;
  }
});

watch([() => props.visible, accountToken], refreshOverview, { immediate: true, flush: "sync" });

onBeforeUnmount(() => {
  previewRequest?.abort();
  usageRequest?.abort();
  authRequest?.abort();
});
</script>

<style lang="scss" scoped>
.accountPanel {
  padding: 0 4px 24px;

  .overview {
    display: grid;
    gap: 16px;

    .profileCard {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 18px;
      border: 1px solid var(--el-border-color-light);
      border-radius: var(--ui-radius-large);
      background: var(--el-fill-color-extra-light);

      .profileActions {
        display: flex;
        flex-shrink: 0;
        flex-wrap: wrap;
        justify-content: flex-end;
        margin-left: auto;
      }

      .profileIcon {
        display: grid;
        place-items: center;
        flex-shrink: 0;
        width: 48px;
        height: 48px;
        border-radius: var(--ui-radius);
        background: var(--el-fill-color-light);

        img {
          width: 34px;
          height: 34px;
          object-fit: contain;

          .dark & { filter: invert(1); }
        }
      }

      .profileInfo {
        flex: 1;
        min-width: 0;

        h3 { margin: 0; color: var(--el-text-color-primary); font-size: 14px; font-weight: 600; overflow-wrap: anywhere; }
        p { margin: 6px 0 0; color: var(--el-text-color-secondary); font-size: 12px; line-height: 1.5; overflow-wrap: anywhere; }
      }
    }

    .accountTabs {
      display: grid;
      gap: 16px;
      min-width: 0;

      .tabSwitch {
        --el-border-radius-base: var(--ui-radius);
        justify-self: start;
      }

      .overviewContent {
        display: grid;
        gap: 16px;

        .summaryGrid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 12px;

          .summaryCard {
            display: grid;
            justify-items: start;
            gap: 14px;
            min-width: 0;
            padding: 18px;
            border: 1px solid var(--el-border-color-light);
            border-radius: var(--ui-radius-large);
            background: var(--el-fill-color-extra-light);

            .summaryLabel {
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 12px;
              width: 100%;
              color: var(--el-text-color-secondary);
              font-size: 13px;
            }

            strong {
              color: var(--el-text-color-primary);
              font-size: 26px;
              font-variant-numeric: tabular-nums;
              overflow-wrap: anywhere;
            }

            .rechargeButton {
              width: 100%;
              min-height: 36px;
              font-weight: 600;
            }
          }
        }

        .usageCard, .trendCard {
          padding: 18px;
          border: 1px solid var(--el-border-color-light);
          border-radius: var(--ui-radius-large);

          h3 { margin: 0 0 18px; color: var(--el-text-color-primary); font-size: 14px; }

          .chartHeader {
            margin-top: 24px;
            padding-bottom: 12px;
            border-bottom: 1px solid var(--el-border-color-lighter);
            color: var(--el-text-color-regular);
            font-size: 13px;
          }

          .usageMetrics {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 12px;
            margin: 0;

            > div {
              display: grid;
              gap: 8px;
              min-width: 0;

              dt { color: var(--el-text-color-secondary); font-size: 12px; }
              dd { margin: 0; color: var(--el-text-color-primary); font-size: 20px; font-weight: 600; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
            }
          }
        }
      }
    }
  }

  .authSection {
    container-type: inline-size;

    .authContent {
      width: 100%;

      .authHeader {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr) auto;
        align-items: center;
        gap: 12px;
        margin-bottom: 24px;
        padding-bottom: 20px;
        border-bottom: 1px solid var(--el-border-color-lighter);

        .authLogo {
          display: grid;
          place-items: center;
          flex-shrink: 0;
          width: 44px;
          height: 44px;
          border-radius: var(--ui-radius);
          background: var(--el-fill-color-light);

          img {
            width: 32px;
            height: 32px;
            object-fit: contain;

            .dark & { filter: invert(1); }
          }
        }

        .authInfo {
          min-width: 0;

          h3 { margin: 0; color: var(--el-text-color-primary); font-size: 15px; font-weight: 600; }
          p { margin: 6px 0 0; color: var(--el-text-color-secondary); font-size: 12px; line-height: 1.5; }
        }

        .authTabs {
          --el-segmented-bg-color: var(--el-fill-color);
          --el-segmented-item-selected-bg-color: var(--el-bg-color);
          --el-segmented-item-selected-color: var(--el-text-color-primary);
          width: 224px;
          padding: 4px;
          border-radius: var(--ui-radius);

          :deep(.el-segmented__item-selected) { border: 1px solid var(--el-border-color-light); }
        }
      }

      .authForm {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 18px;

        &.singleColumn {
          grid-template-columns: minmax(0, 1fr);
        }

        :deep(.el-form-item) { min-width: 0; margin-bottom: 0; }
        :deep(.el-form-item__label) { height: auto; margin-bottom: 6px; font-size: 12px; line-height: 18px; }
        :deep(.el-input__wrapper) { min-height: 36px; background: var(--el-bg-color); }

        .submitButton { justify-self: end; align-self: end; min-width: 140px; height: 36px; margin: 0; }

        .authActions {
          display: flex;
          align-items: center;
          justify-content: space-between;
          align-self: end;
          gap: 16px;

          &.fullSpan { grid-column: 1 / -1; }
          .registerTip { color: var(--el-text-color-secondary); font-size: 12px; }
        }
      }

      @container (max-width: 560px) {
        .authHeader {
          grid-template-columns: auto minmax(0, 1fr);

          .authTabs { grid-column: 1 / -1; width: 100%; }
        }

        .authForm {
          grid-template-columns: minmax(0, 1fr);

          .submitButton { width: 100%; }
        }
      }
    }
  }

  @media (max-width: 700px) {
    .overview {
      .profileCard { flex-wrap: wrap; padding: 14px; }
      .accountTabs .overviewContent {
        .summaryGrid { grid-template-columns: minmax(0, 1fr); }
        .usageCard .usageMetrics { grid-template-columns: minmax(0, 1fr); }
      }
    }
  }
}
</style>
