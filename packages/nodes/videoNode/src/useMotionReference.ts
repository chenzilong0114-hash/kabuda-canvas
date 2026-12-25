import { computed, inject, onScopeDispose, reactive, watch, type ComputedRef, type Ref } from "vue";
import { ElMessageBox } from "element-plus";
import { t, translate } from "@toonflow/i18n/vue";
import { checkMotion, describeMotionReport, type MotionAdvice, type MotionReport } from "./motionReport";
import type { NodeInputValue } from "@toonflow/nodes-scaffold/values";
import type { ReferenceMention } from "@toonflow/node-shared/useNodeReferences";

export const motionRoles = ["person", "product", "scene", "style"] as const;
export type MotionRole = typeof motionRoles[number];
export type MotionData = { retake?: boolean; duration?: number; motionRoles?: Record<string, MotionRole>; motionNotes?: boolean };

// 同一文件只体检一次；生成结果和工具输出每次都是新路径，内容不会变。
const reports = new Map<string, Promise<MotionReport>>();

/** 按节点名称猜参考图的用途，用户可以改。先认产品和场景，避免“模特背包”被当成人物之外的东西。 */
function guessRole(label: string): MotionRole | undefined {
  if (/背景|场景|布景|空棚|空镜|环境|影棚|scene|background|studio/i.test(label)) return "scene";
  if (/人物|角色|模特|定妆|变装|穿搭|女孩|男孩|脸|person|character|model|face/i.test(label)) return "person";
  if (/产品|商品|包|鞋|瓶|盒|首饰|手机|product|bag|shoe/i.test(label)) return "product";
  if (/风格|色调|style/i.test(label)) return "style";
}

/**
 * 识别动捕引导视频（灰度深度或线稿），检查它是否适合生成，并给每张参考图分工。
 * 说明文字随提示词一起提交：每份素材写清只采用什么、不采用什么，动作只听动作参考的。
 */
export function useMotionReference(data: ComputedRef<MotionData>, refList: Ref<NodeInputValue[]>, mentions: Ref<ReferenceMention[]>) {
  const getDirectory = inject<() => string>("workspaceDirectory", () => "");
  const states = reactive(new Map<string, MotionReport | "checking" | "failed">());
  const controller = new AbortController();
  onScopeDispose(() => controller.abort());

  const videos = computed(() => data.value.retake ? [] : refList.value.flatMap((item, index) =>
    item.dataType === "VIDEO" && item.value ? [{ url: item.value.url, number: index + 1 }] : []));

  function check(url: string) {
    const directory = getDirectory(), key = `${directory}\n${url}`;
    let report = reports.get(key);
    if (!report) {
      report = checkMotion(directory, url);
      reports.set(key, report);
      report.catch(() => reports.delete(key));
    }
    return report;
  }
  watch(() => videos.value.map(video => video.url).join("\n"), () => {
    for (const { url } of videos.value) {
      const state = states.get(url);
      if (state && state !== "failed") continue;
      states.set(url, "checking");
      // 体检只是提醒：读取失败（格式不支持、远程模式）时不拦生成。
      void check(url).then(report => states.set(url, report), () => states.set(url, "failed"));
    }
  }, { immediate: true });

  const guides = computed(() => videos.value.flatMap(video => {
    const report = states.get(video.url);
    return typeof report === "object" && report.kind !== "footage" ? [{ ...video, report }] : [];
  }));
  const active = computed(() => guides.value.length > 0);
  const checking = computed(() => videos.value.some(video => states.get(video.url) === "checking"));

  const images = computed(() => {
    const items = refList.value.flatMap((item, index) => {
      if (item.dataType !== "IMAGE") return [];
      const mention = mentions.value.find(other => other.value === `{{ref ${index + 1}}}`);
      const key = mention?.id ?? `${item.source}/${item.sourceHandle}`, label = mention?.label ?? "";
      return [{ key, label, number: index + 1, role: data.value.motionRoles?.[key] ?? guessRole(label) }];
    });
    // 都认不出时，第一张按人物处理，其余按产品处理。
    let person = items.some(item => item.role === "person");
    return items.map(item => {
      if (item.role) return { ...item, role: item.role };
      const role: MotionRole = person ? "product" : "person";
      person = true;
      return { ...item, role };
    });
  });
  function setRole(key: string, role: MotionRole) {
    data.value.motionRoles = { ...data.value.motionRoles, [key]: role };
  }

  const issues = computed<MotionAdvice[]>(() => {
    if (!active.value) return [];
    const found = guides.value.flatMap(guide => describeMotionReport(guide.report));
    const roles = new Set(images.value.map(item => item.role));
    if (!images.value.length) found.push({ level: "fail", text: t`只连了动作参考，没有彩色参考图，成片可能是灰的。`, advice: t`至少连一张人物图。` });
    else {
      if (!roles.has("person")) found.push({ level: "warn", text: t`没有人物图，长相由模型自己决定。`, advice: t`连一张人物图，并选为「人物」。` });
      if (!roles.has("scene")) found.push({ level: "warn", text: t`没有场景图，背景由模型自己决定，容易和人物脱节。`, advice: t`连一张不带人的场景图，并选为「场景」。` });
    }
    const longest = Math.max(...guides.value.map(guide => guide.report.seconds)), duration = data.value.duration;
    if (duration !== undefined && Math.abs(duration - longest) > 1.2) {
      found.push({ level: "warn", text: t`动作参考 ${longest} 秒，要生成 ${duration} 秒，动作会被拉伸或自由发挥。`, advice: t`把时长改成 ${Math.round(longest)} 秒左右。` });
    }
    return found.sort((left, right) => Number(right.level === "fail") - Number(left.level === "fail"));
  });
  const blocking = computed(() => issues.value.filter(item => item.level === "fail"));

  const notesEnabled = computed({ get: () => data.value.motionNotes !== false, set: value => { data.value.motionNotes = value; } });
  /** 随提示词提交的参考分工。写给模型看，固定中文，不随界面语言变化。 */
  const notes = computed(() => {
    if (!active.value) return "";
    const roleNotes: Record<MotionRole, string> = {
      person: "只用来确定人物的长相、发型、体型和穿着，不采用它的姿势和背景。",
      product: "只用来确定产品的外形、颜色、材质和图案；大小按真实比例，跟随动作参考里对应的物体一起运动。",
      scene: "只用来确定场景和光线，不采用其中的人物。",
      style: "只作色调和风格参考，不采用它的内容。",
    };
    return [
      "参考分工：",
      ...guides.value.map(guide => `{{ref ${guide.number}}} 是动作参考白模，只采用人物动作、节奏、走位、镜头运动，以及物体与人物的相对位置；不采用白模的材质、明暗和空白背景。`),
      ...images.value.map(item => `{{ref ${item.number}}} ${roleNotes[item.role]}`),
      "按以上分工重新渲染成真实彩色画面，从第一帧起就是正常颜色。人物与场景的光线方向一致，脚下有接触阴影，边缘自然融合，没有描边、箭头、文字和重影。",
    ].join("\n");
  });

  /** 提交前确认体检已完成，返回会导致废片的问题。 */
  async function findProblems() {
    await Promise.all(videos.value.map(video => check(video.url).then(report => states.set(video.url, report), () => states.set(video.url, "failed"))));
    return blocking.value;
  }

  /** 界面提交前调用：有会导致废片的问题时说明原因，由用户决定是否仍然生成。 */
  async function confirmProblems() {
    if (!videos.value.length) return true;
    const problems = await findProblems();
    if (!problems.length) return true;
    return ElMessageBox.confirm(problems.map(item => item.text + item.advice).join("\n"), translate("这条动作参考很可能出废片"), {
      type: "warning", confirmButtonText: translate("仍然生成"), cancelButtonText: translate("先去修改"), customStyle: { whiteSpace: "pre-line" },
    }).then(() => true, () => false);
  }

  return { active, checking, confirmProblems, images, setRole, issues, blocking, notes, notesEnabled, findProblems };
}

export type MotionReference = ReturnType<typeof useMotionReference>;
