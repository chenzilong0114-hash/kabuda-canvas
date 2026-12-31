import {
  buildKabudaLanguageProviderSource,
  buildKabudaMediaProviderSource,
  buildKabudaModelCatalogList,
  getActiveKabudaCatalogVersion,
  kabudaAudioModels,
  kabudaChatModels,
  kabudaImageModels,
  kabudaRechargeShopUrl,
  kabudaStudioUrl,
  kabudaVideoModels,
  syncRemoteKabudaCatalog,
} from "./kabudaCatalog";
import { getKabudaGatewayOrigin } from "./kabudaBootstrap";
import type {
  AuthenticatedOptions,
  Captcha,
  Channel,
  CreateSubAccountParams,
  ExploreDetail,
  ExplorePage,
  ExploreParams,
  ExploreProcess,
  ExploreSubmission,
  ExploreUploadSignature,
  ExploreUploadSignatureParams,
  ForgotPasswordParams,
  HomeAdvertisements,
  Login,
  LoginParams,
  ModelData,
  ModelDataParams,
  Plugin,
  PluginExistence,
  PluginIdentity,
  PluginsParams,
  PluginUploadSignature,
  PluginUploadSignatureParams,
  PointsConsumption,
  PointsConsumptionParams,
  PreviewData,
  ProviderSources,
  RegisterParams,
  RequestOptions,
  SmsParams,
  Sponsor,
  SubAccountsPage,
  SubAccountsParams,
  TaskRecordsPage,
  TaskRecordsParams,
  UpdatePluginParams,
  UploadExploreProjectParams,
  UploadPluginParams,
  UsageStatistics,
  UsageStatisticsParams,
  Vendor,
  VendorKind,
  VendorSource,
  WalletActivity,
  WalletBonusBatchesPage,
  WalletBonusBatchesParams,
  WalletOrdersPage,
  WalletOrdersParams,
  WalletPayment,
  WalletPaymentParams,
  WalletPaymentStatus,
  WalletPlan,
  WalletPresentation,
} from "./types";

// 人民币实结：¥1.00 = 500,000 NewAPI 内部额度
const quotaPerCny = 500000;
const sessionPrefix = "kb1.";

type KabudaSession = {
  mode: "account" | "apikey";
  apiKey: string;
  accessToken?: string;
  userId?: number;
  userName?: string;
};

type NewApiEnvelope<T> = {
  success?: boolean;
  message?: string;
  data?: T;
};

type NewApiUser = {
  id: number;
  username: string;
  display_name?: string;
  email?: string;
  quota?: number;
  used_quota?: number;
  request_count?: number;
};

type NewApiToken = {
  id: number;
  key?: string;
  name: string;
  status: number;
  created_time: number;
  expired_time: number;
  remain_quota: number;
  unlimited_quota: boolean;
  group?: string;
};

type NewApiLogItem = {
  id: number;
  created_at: number;
  type: number;
  content?: string;
  token_name?: string;
  model_name?: string;
  quota?: number;
  use_time?: number;
  request_id?: string;
};

type NewApiQuotaPoint = {
  created_at: number;
  model_name: string;
  count: number;
  quota: number;
};

function fail(message: string, status = 400): never {
  throw Object.assign(new Error(message), { status });
}

function encodeSession(session: KabudaSession): string {
  return sessionPrefix + Buffer.from(JSON.stringify(session), "utf8").toString("base64url");
}

function decodeSession(rawToken: string): KabudaSession {
  const trimmed = rawToken.trim();
  if (!trimmed) fail("未登录 Kabuda AI 账号，请先登录或绑定密钥", 401);
  if (trimmed.startsWith(sessionPrefix)) {
    try {
      const parsed = JSON.parse(Buffer.from(trimmed.slice(sessionPrefix.length), "base64url").toString("utf8")) as Partial<KabudaSession>;
      if (typeof parsed?.apiKey === "string" && parsed.apiKey.trim()) {
        return {
          mode: parsed.mode === "account" ? "account" : "apikey",
          apiKey: parsed.apiKey.trim(),
          accessToken: typeof parsed.accessToken === "string" ? parsed.accessToken : undefined,
          userId: typeof parsed.userId === "number" ? parsed.userId : undefined,
          userName: typeof parsed.userName === "string" ? parsed.userName : undefined,
        };
      }
    } catch {
      fail("登录凭证已损坏，请重新登录 Kabuda AI", 401);
    }
  }
  const normalizedKey = trimmed.startsWith("sk-") ? trimmed : `sk-${trimmed}`;
  return { mode: "apikey", apiKey: normalizedKey };
}

function maskApiKey(key: string): string {
  if (key.length <= 10) return "sk-••••";
  return `${key.slice(0, 7)}••••${key.slice(-4)}`;
}

function quotaToCny(quota: number | undefined): number {
  return Number((((quota ?? 0) / quotaPerCny) || 0).toFixed(4));
}

function formatDay(timestampSeconds: number): string {
  const date = new Date(timestampSeconds * 1000);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export class Toonflow implements Channel {
  private readonly baseUrl: string;

  constructor(baseUrl = getKabudaGatewayOrigin()) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
  }

  private async requestNewApi<T>(input: {
    path: string;
    method?: "GET" | "POST" | "PUT" | "DELETE";
    body?: unknown;
    bearer?: string;
    userId?: number;
    signal?: AbortSignal;
  }): Promise<T> {
    const headers = new Headers({ Accept: "application/json" });
    if (input.body !== undefined) headers.set("Content-Type", "application/json");
    if (input.bearer) headers.set("Authorization", `Bearer ${input.bearer}`);
    if (input.userId) headers.set("New-Api-User", String(input.userId));

    const timeout = AbortSignal.timeout(25000);
    const signal = input.signal ? AbortSignal.any([input.signal, timeout]) : timeout;
    const response = await fetch(`${this.baseUrl}${input.path}`, {
      method: input.method ?? "GET",
      headers,
      body: input.body === undefined ? undefined : JSON.stringify(input.body),
      signal,
    });
    const text = await response.text();
    let parsed: NewApiEnvelope<T> | undefined;
    try {
      parsed = JSON.parse(text) as NewApiEnvelope<T>;
    } catch {
      fail(response.ok ? "Kabuda AI 网关返回格式异常" : `Kabuda AI 请求失败 (HTTP ${response.status})`, response.status || 502);
    }
    if (!response.ok || parsed?.success === false) {
      fail(parsed?.message || `Kabuda AI 请求失败 (HTTP ${response.status})`, response.status === 401 ? 401 : 400);
    }
    return parsed?.data as T;
  }

  private async verifyApiKey(rawKey: string, signal?: AbortSignal) {
    const clean = rawKey.trim().replace(/^Bearer\s+/i, "");
    const apiKey = clean.startsWith("sk-") ? clean : `sk-${clean}`;
    const usage = await this.requestNewApi<{
      name?: string;
      total_available?: number;
      total_used?: number;
      unlimited_quota?: boolean;
      user_quota?: { total_available?: number; total_used?: number };
    }>({
      path: "/api/usage/token/",
      bearer: apiKey,
      signal,
    });
    const available = usage?.user_quota?.total_available ?? usage?.total_available ?? 0;
    const used = usage?.user_quota?.total_used ?? usage?.total_used ?? 0;
    return {
      apiKey,
      name: usage?.name || "Kabuda AI 密钥用户",
      balance: quotaToCny(available),
      used: quotaToCny(used),
    };
  }

  private async ensureUserApiKey(accessToken: string, userId: number, signal?: AbortSignal): Promise<string> {
    let tokenPage = await this.requestNewApi<{ items?: NewApiToken[] } | NewApiToken[]>({
      path: "/api/token/?p=1&size=50",
      bearer: accessToken,
      userId,
      signal,
    });
    let items = Array.isArray(tokenPage) ? tokenPage : (tokenPage?.items ?? []);
    let active = items.find(item => item.status === 1);
    if (!active) {
      await this.requestNewApi<unknown>({
        path: "/api/token/",
        method: "POST",
        bearer: accessToken,
        userId,
        signal,
        body: {
          name: "默认专属密钥",
          remain_quota: 0,
          expired_time: -1,
          unlimited_quota: true,
          model_limits_enabled: false,
          model_limits: "",
          group: "default",
          allow_ips: "",
        },
      });
      tokenPage = await this.requestNewApi<{ items?: NewApiToken[] } | NewApiToken[]>({
        path: "/api/token/?p=1&size=20",
        bearer: accessToken,
        userId,
        signal,
      });
      items = Array.isArray(tokenPage) ? tokenPage : (tokenPage?.items ?? []);
      active = items.find(item => item.status === 1) ?? items[0];
    }
    if (!active) fail("未能在 Kabuda AI 自动签发密钥，请前往控制台创建一个令牌");
    const keyResult = await this.requestNewApi<{ key?: string }>({
      path: `/api/token/${active.id}/key`,
      method: "POST",
      bearer: accessToken,
      userId,
      body: {},
      signal,
    }).catch(() => ({ key: active?.key }));
    const raw = (keyResult?.key || active.key || "").trim();
    if (!raw) fail("无法读取 Kabuda AI 密钥，请使用 sk-... 密钥直连模式");
    return raw.startsWith("sk-") ? raw : `sk-${raw}`;
  }

  async getCaptcha(): Promise<Captcha> {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="108" height="38" viewBox="0 0 108 38"><rect width="108" height="38" rx="6" fill="#101827"/><text x="54" y="24" fill="#38bdf8" font-family="monospace" font-size="14" font-weight="bold" text-anchor="middle">KABUDA</text></svg>`;
    return { svg: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`, captcha: "kabuda" };
  }

  async sendSmsCode(_params: SmsParams): Promise<number> {
    return 60;
  }

  async register(params: RegisterParams, options?: RequestOptions): Promise<{ userCode: string }> {
    const username = params.userName.trim();
    const email = params.phone?.includes("@") ? params.phone.trim() : "";
    await this.requestNewApi<unknown>({
      path: "/api/user/register",
      method: "POST",
      signal: options?.signal,
      body: {
        username,
        password: params.password,
        email,
        aff_code: params.invitationCode?.trim() || "",
      },
    });
    return { userCode: username };
  }

  async login(params: LoginParams, options?: RequestOptions): Promise<Login> {
    const userName = params.userName.trim();
    const password = params.password.trim();

    // 支持直接粘贴 sk-... 密钥一键直连
    if (userName === "__apikey__" || userName.startsWith("sk-") || (password.startsWith("sk-") && password.length >= 20)) {
      const candidateKey = password.startsWith("sk-") ? password : userName;
      const verified = await this.verifyApiKey(candidateKey, options?.signal);
      return {
        token: encodeSession({ mode: "apikey", apiKey: verified.apiKey, userName: verified.name }),
        info: {
          userName: verified.name,
          phone: `${maskApiKey(verified.apiKey)} · Kabuda AI`,
        },
      };
    }

    const loginData = await this.requestNewApi<{
      access_token?: string;
      user?: NewApiUser;
      require_2fa?: boolean;
      require_verification?: boolean;
    }>({
      path: "/api/user/login",
      method: "POST",
      signal: options?.signal,
      body: { username: userName, password: params.password },
    });

    if (loginData?.require_2fa || loginData?.require_verification) {
      fail(`该账号开启了二次验证，请先在 ${kabudaStudioUrl} 复制 sk-... 密钥后使用「密钥直连」登录`);
    }
    const accessToken = loginData?.access_token?.trim();
    const user = loginData?.user;
    if (!accessToken || !user?.id) fail("Kabuda AI 登录响应缺少凭证，请重试");

    const apiKey = await this.ensureUserApiKey(accessToken, user.id, options?.signal);
    const displayName = user.display_name || user.username || userName;
    return {
      token: encodeSession({
        mode: "account",
        apiKey,
        accessToken,
        userId: user.id,
        userName: displayName,
      }),
      info: {
        userName: displayName,
        phone: user.email || `${maskApiKey(apiKey)} · Kabuda AI`,
      },
    };
  }

  async forgotPassword(_params: ForgotPasswordParams): Promise<string> {
    fail(`请前往 Kabuda AI 控制台 (${kabudaStudioUrl}) 重置密码或直接使用 sk-... 密钥连接`);
  }

  async getProviderSource(options: AuthenticatedOptions): Promise<ProviderSources> {
    await syncRemoteKabudaCatalog({ force: true, signal: options.signal });
    const session = decodeSession(options.token);
    return {
      language: buildKabudaLanguageProviderSource({ id: "Toonflow", origin: this.baseUrl, token: session.apiKey }),
      media: buildKabudaMediaProviderSource({ id: "toonflow", origin: this.baseUrl, token: session.apiKey }),
    };
  }

  async getVendors(_kind: VendorKind): Promise<Vendor[]> {
    await syncRemoteKabudaCatalog();
    const total = kabudaVideoModels.length + kabudaImageModels.length + kabudaAudioModels.length + kabudaChatModels.length;
    return [
      {
        id: "kabudaAi",
        name: "Kabuda AI 官方算力枢纽",
        description: `一站驱动 ${kabudaVideoModels.length} 款全明星视频（含即梦 2.6 双策略、Muse 60s 视频参考、万相 45s、海螺 H3）、${kabudaImageModels.length} 款旗舰生图、${kabudaAudioModels.length} 款音频音乐与 ${kabudaChatModels.length} 款多模态推理模型（共 ${total} 款 · 支持云端热更新 · 人民币明码实结，${this.baseUrl}）`,
        updateTime: Date.now(),
        version: getActiveKabudaCatalogVersion(),
      },
    ];
  }

  async getVendorSource(id: string, kind: VendorKind): Promise<VendorSource> {
    if (id !== "kabudaAi") fail("仅支持内置 Kabuda AI 官方供应商");
    await syncRemoteKabudaCatalog({ force: true });
    const source = kind === "language"
      ? buildKabudaLanguageProviderSource({ id: "kabudaAi", origin: this.baseUrl })
      : buildKabudaMediaProviderSource({ id: "kabudaAi", origin: this.baseUrl });
    return {
      id: "kabudaAi",
      name: "Kabuda AI 官方算力枢纽",
      description: `Kabuda AI 统一多模态算力网关 (${this.baseUrl})`,
      updateTime: Date.now(),
      version: getActiveKabudaCatalogVersion(),
      source,
    };
  }

  async getPreviewData(options: AuthenticatedOptions): Promise<PreviewData> {
    const session = decodeSession(options.token);
    const nowSec = Math.floor(Date.now() / 1000);
    const startSec = nowSec - 13 * 86400;
    const dailyMap = new Map<string, number>();
    for (let i = 13; i >= 0; i--) {
      dailyMap.set(formatDay(nowSec - i * 86400), 0);
    }

    if (session.mode === "account" && session.accessToken && session.userId) {
      try {
        const [self, quotaPoints] = await Promise.all([
          this.requestNewApi<NewApiUser>({
            path: "/api/user/self",
            bearer: session.accessToken,
            userId: session.userId,
            signal: options.signal,
          }),
          this.requestNewApi<NewApiQuotaPoint[]>({
            path: `/api/data/self?start_timestamp=${startSec}&end_timestamp=${nowSec}`,
            bearer: session.accessToken,
            userId: session.userId,
            signal: options.signal,
          }).catch(() => [] as NewApiQuotaPoint[]),
        ]);
        for (const point of Array.isArray(quotaPoints) ? quotaPoints : []) {
          const day = formatDay(point.created_at);
          dailyMap.set(day, Number(((dailyMap.get(day) ?? 0) + quotaToCny(point.quota)).toFixed(4)));
        }
        return {
          totalPoints: quotaToCny(self?.quota),
          bonusBalance: 0,
          totalConsumption: quotaToCny(self?.used_quota),
          daily: [...dailyMap.entries()].map(([date, total]) => ({ date, total })),
        };
      } catch {
        // accessToken 过期时自动降级为 sk-... 密钥实时查询余额
      }
    }

    const verified = await this.verifyApiKey(session.apiKey, options.signal);
    return {
      totalPoints: verified.balance,
      bonusBalance: 0,
      totalConsumption: verified.used,
      daily: [...dailyMap.entries()].map(([date, total]) => ({ date, total })),
    };
  }

  async getUsageStatistics(params: UsageStatisticsParams, options: AuthenticatedOptions): Promise<UsageStatistics> {
    const session = decodeSession(options.token);
    const startSec = Math.max(0, Math.floor(params.startTime / 1000));
    const endSec = Math.max(startSec, Math.floor(params.finishTime / 1000));
    if (session.mode !== "account" || !session.accessToken || !session.userId) {
      return {
        summary: { totalRequests: 0, totalAmount: 0 },
        dates: [formatDay(endSec || Math.floor(Date.now() / 1000))],
        series: [],
        models: [],
        keys: [],
      };
    }

    const points = await this.requestNewApi<NewApiQuotaPoint[]>({
      path: `/api/data/self?start_timestamp=${startSec}&end_timestamp=${endSec}`,
      bearer: session.accessToken,
      userId: session.userId,
      signal: options.signal,
    }).catch(() => [] as NewApiQuotaPoint[]);

    const list = Array.isArray(points) ? points : [];
    const dateSet = new Set<string>();
    const modelSet = new Set<string>();
    let totalRequests = 0;
    let totalAmount = 0;
    const bucket = new Map<string, Map<string, number>>();

    for (const item of list) {
      if (params.modelName && item.model_name !== params.modelName) continue;
      const day = formatDay(item.created_at);
      const model = item.model_name || "unknown";
      const amount = quotaToCny(item.quota);
      dateSet.add(day);
      modelSet.add(model);
      totalRequests += Number(item.count || 0);
      totalAmount += amount;
      const byDay = bucket.get(model) ?? new Map<string, number>();
      byDay.set(day, Number(((byDay.get(day) ?? 0) + amount).toFixed(4)));
      bucket.set(model, byDay);
    }

    const dates = dateSet.size ? [...dateSet].sort() : [formatDay(endSec || Math.floor(Date.now() / 1000))];
    const models = [...modelSet].sort();
    const series = models.map(model => ({
      name: model,
      data: dates.map(day => bucket.get(model)?.get(day) ?? 0),
    }));

    return {
      summary: { totalRequests, totalAmount: Number(totalAmount.toFixed(4)) },
      dates,
      series,
      models,
      keys: [],
    };
  }

  async getTaskRecords(params: TaskRecordsParams, options: AuthenticatedOptions): Promise<TaskRecordsPage> {
    const session = decodeSession(options.token);
    if (session.mode !== "account" || !session.accessToken || !session.userId) {
      return { list: [], total: 0 };
    }
    const query = new URLSearchParams({
      p: String(Math.max(1, params.page)),
      page_size: String(Math.min(100, Math.max(1, params.limit))),
      type: "2",
    });
    if (params.taskId?.trim()) query.set("model_name", params.taskId.trim());
    const data = await this.requestNewApi<{ items?: NewApiLogItem[]; total?: number }>({
      path: `/api/log/self?${query.toString()}`,
      bearer: session.accessToken,
      userId: session.userId,
      signal: options.signal,
    }).catch(() => ({ items: [], total: 0 }));

    const items = Array.isArray(data?.items) ? data.items : [];
    return {
      total: Number(data?.total ?? items.length),
      list: items.map(item => ({
        id: item.id,
        taskId: item.request_id || `kabuda-${item.id}`,
        modelName: item.model_name || "unknown",
        amount: quotaToCny(item.quota),
        duration: typeof item.use_time === "number" ? item.use_time : null,
        status: 2,
        result: item.content || "",
        resultUrl: "",
        keyName: item.token_name || "",
        errorReason: "",
        createdAt: (item.created_at || 0) * 1000,
        completedAt: (item.created_at || 0) * 1000,
      })),
    };
  }

  async getPointsConsumption(params: PointsConsumptionParams, options: AuthenticatedOptions): Promise<PointsConsumption> {
    const stats = await this.getUsageStatistics({ startTime: params.startTime, finishTime: params.finishTime }, options);
    return { total: stats.summary.totalAmount, count: stats.summary.totalRequests };
  }

  async getSubAccounts(params: SubAccountsParams, options: AuthenticatedOptions): Promise<SubAccountsPage> {
    const session = decodeSession(options.token);
    if (session.mode !== "account" || !session.accessToken || !session.userId) {
      return {
        total: 1,
        list: [
          {
            id: 1,
            name: "当前直连密钥",
            credential: session.apiKey,
            balance: 0,
            groupId: 1,
            quotaType: 0,
            expirationType: 0,
            expiresAt: 0,
            createdAt: Date.now(),
            state: 1,
          },
        ],
      };
    }

    const data = await this.requestNewApi<{ items?: NewApiToken[]; total?: number } | NewApiToken[]>({
      path: `/api/token/?p=${Math.max(1, params.page)}&size=${Math.min(100, Math.max(1, params.limit))}`,
      bearer: session.accessToken,
      userId: session.userId,
      signal: options.signal,
    });
    const rawItems = Array.isArray(data) ? data : (data?.items ?? []);
    const list = await Promise.all(rawItems.map(async item => {
      const keyRes = await this.requestNewApi<{ key?: string }>({
        path: `/api/token/${item.id}/key`,
        method: "POST",
        bearer: session.accessToken,
        userId: session.userId,
        body: {},
        signal: options.signal,
      }).catch(() => ({ key: item.key }));
      const rawKey = (keyRes?.key || item.key || "").trim();
      const credential = rawKey ? (rawKey.startsWith("sk-") ? rawKey : `sk-${rawKey}`) : "";
      return {
        id: item.id,
        name: item.name,
        credential,
        balance: quotaToCny(item.remain_quota),
        groupId: 1,
        quotaType: (item.unlimited_quota ? 0 : 1) as 0 | 1,
        expirationType: (item.expired_time === -1 ? 0 : 1) as 0 | 1,
        expiresAt: item.expired_time === -1 ? 0 : item.expired_time * 1000,
        createdAt: item.created_time * 1000,
        state: item.status === 1 ? 1 : 0,
      };
    }));
    const keyword = params.credential?.trim();
    const filtered = keyword ? list.filter(item => item.credential.includes(keyword) || item.name.includes(keyword)) : list;
    return {
      list: filtered,
      total: Array.isArray(data) ? filtered.length : Number(data?.total ?? filtered.length),
    };
  }

  async createSubAccount(params: CreateSubAccountParams, options: AuthenticatedOptions): Promise<void> {
    const session = decodeSession(options.token);
    if (session.mode !== "account" || !session.accessToken || !session.userId) {
      fail(`当前为密钥直连模式，请使用账号密码登录或前往 ${kabudaStudioUrl} 创建新密钥`);
    }
    await this.requestNewApi<unknown>({
      path: "/api/token/",
      method: "POST",
      bearer: session.accessToken,
      userId: session.userId,
      signal: options.signal,
      body: {
        name: params.name.trim(),
        unlimited_quota: params.quotaType === 0,
        remain_quota: params.quotaType === 1 ? Math.round((params.balance ?? 0) * quotaPerCny) : 0,
        expired_time: params.expirationType === 1 && params.expiresAt ? Math.floor(params.expiresAt / 1000) : -1,
        model_limits_enabled: false,
        model_limits: "",
        group: "default",
        allow_ips: "",
      },
    });
  }

  async removeSubAccount(id: number, options: AuthenticatedOptions): Promise<void> {
    const session = decodeSession(options.token);
    if (session.mode !== "account" || !session.accessToken || !session.userId) {
      fail(`当前为密钥直连模式，请前往 ${kabudaStudioUrl} 管理密钥`);
    }
    await this.requestNewApi<unknown>({
      path: `/api/token/${id}`,
      method: "DELETE",
      bearer: session.accessToken,
      userId: session.userId,
      signal: options.signal,
    });
  }

  async getWalletOrders(params: WalletOrdersParams, options: AuthenticatedOptions): Promise<WalletOrdersPage> {
    const session = decodeSession(options.token);
    if (session.mode !== "account" || !session.accessToken || !session.userId) {
      return { list: [], total: 0 };
    }
    const query = new URLSearchParams({
      p: String(Math.max(1, params.page)),
      page_size: String(Math.min(100, Math.max(1, params.limit))),
      type: "1",
    });
    const data = await this.requestNewApi<{ items?: NewApiLogItem[]; total?: number }>({
      path: `/api/log/self?${query.toString()}`,
      bearer: session.accessToken,
      userId: session.userId,
      signal: options.signal,
    }).catch(() => ({ items: [], total: 0 }));
    const items = Array.isArray(data?.items) ? data.items : [];
    return {
      total: Number(data?.total ?? items.length),
      list: items.map(item => {
        const cny = quotaToCny(item.quota);
        return {
          id: item.id,
          name: item.content || "Kabuda AI 额度兑换",
          amount: cny,
          points: cny,
          orderNumber: `TOPUP-${item.id}`,
          type: 1,
          status: 2,
          paymentMethod: "兑换码",
          createdAt: (item.created_at || 0) * 1000,
          paidAt: (item.created_at || 0) * 1000,
          remark: item.content || "",
        };
      }),
    };
  }

  async getWalletPlans(): Promise<WalletPlan[]> {
    return [];
  }

  async getWalletPresentation(): Promise<WalletPresentation> {
    return {
      agreement: null,
      activities: [],
      pricing: { rechargeDiscount: 1, agentFirstRecharge: false },
      serverTime: Date.now(),
    };
  }

  async getWalletActivity(): Promise<WalletActivity> {
    return { eligible: false, firstRechargeDiscount: 1, serverTime: Date.now() };
  }

  async getWalletBonusBatches(): Promise<WalletBonusBatchesPage> {
    return {
      list: [],
      total: 0,
      summary: {
        availableAmount: 0,
        expiringSoonAmount: 0,
        nextExpiresAt: null,
        counts: { available: 0, used: 0, expired: 0 },
      },
    };
  }

  async exchangeWalletCode(code: string, options: AuthenticatedOptions): Promise<void> {
    const clean = code.trim();
    if (!clean) fail("请输入 Kabuda AI 兑换码");
    const session = decodeSession(options.token);
    if (session.mode !== "account" || !session.accessToken || !session.userId) {
      fail(`密钥直连模式下无法直接核销兑换码，请退出后用 Kabuda AI 账号密码登录，或前往 ${kabudaStudioUrl} 充值`);
    }
    await this.requestNewApi<unknown>({
      path: "/api/user/topup",
      method: "POST",
      bearer: session.accessToken,
      userId: session.userId,
      body: { key: clean },
      signal: options.signal,
    });
  }

  async createWalletPayment(_params: WalletPaymentParams): Promise<WalletPayment> {
    fail(`请使用上方兑换码秒充，或点击前往官方充值站 (${kabudaRechargeShopUrl}) 购买充值卡`);
  }

  async getWalletPaymentStatus(_orderNumber: string): Promise<WalletPaymentStatus> {
    return { status: 0 };
  }

  async getModelData(params: ModelDataParams): Promise<ModelData[]> {
    await syncRemoteKabudaCatalog();
    const all = buildKabudaModelCatalogList();
    if (params.type === "all") return all;
    return all.filter(item => item.type === params.type);
  }

  async getPlugins(_params: PluginsParams): Promise<{ list: Plugin[]; total: number }> {
    return { list: [], total: 0 };
  }

  async getPluginExistence(plugins: PluginIdentity[]): Promise<PluginExistence[]> {
    return plugins.map(item => ({ ...item, exists: false }));
  }

  async toggleCollection(): Promise<{ collected: boolean }> {
    return { collected: false };
  }

  async getPluginUploadSignature(_params: PluginUploadSignatureParams): Promise<PluginUploadSignature> {
    fail("已关闭外部社区插件上传");
  }

  async uploadPlugin(_params: UploadPluginParams): Promise<string> {
    fail("已关闭外部社区插件上传");
  }

  async updatePlugin(_params: UpdatePluginParams): Promise<string> {
    fail("已关闭外部社区插件上传");
  }

  async deletePlugin(_id: number): Promise<string> {
    fail("已关闭外部社区插件管理");
  }

  async getExploreProjects(_params: ExploreParams): Promise<ExplorePage> {
    return { categories: [], list: [], nextCursor: null };
  }

  async getExploreProject(_projectId: string): Promise<ExploreDetail> {
    fail("社区探索内容已关闭", 404);
  }

  async getExploreProcess(_projectId: string): Promise<ExploreProcess> {
    return { canvases: [] };
  }

  async getExploreDownload(_projectId: string): Promise<{ downloadUrl: string }> {
    fail("社区探索内容已关闭", 404);
  }

  async getExploreUploadSignature(_params: ExploreUploadSignatureParams): Promise<ExploreUploadSignature> {
    fail("社区探索内容已关闭", 404);
  }

  async uploadExploreProject(_params: UploadExploreProjectParams): Promise<ExploreSubmission> {
    fail("社区探索内容已关闭", 404);
  }

  async getSponsorList(): Promise<Sponsor[]> {
    return [];
  }

  async getAdvertisements(): Promise<HomeAdvertisements> {
    return { banner: null, banners: [], bannerMode: "carousel", bannerInterval: 5, sidebar: [] };
  }
}
