<template>
  <canvas ref="silkCanvas" class="appleSilkBackground" aria-hidden="true" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";

const props = defineProps<{ scrollTop: number }>();
const silkCanvas = ref<HTMLCanvasElement>();
const events = new AbortController();

const pointer = { x: 0.65, y: 0.35, targetX: 0.65, targetY: 0.35 };
let ctx: CanvasRenderingContext2D | null = null;
let resizeObserver: ResizeObserver | undefined;
let themeObserver: MutationObserver | undefined;
let reducedMotion: MediaQueryList | undefined;
let rafId = 0;
let elapsed = 0;
let lastTs = 0;
let width = 0;
let height = 0;
let dpr = 1;
let isDark = false;

type OrbSpec = {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  speedX: number;
  speedY: number;
  phase: number;
  radiusScale: number;
  lightRgb: string;
  lightAlpha: number;
  darkRgb: string;
  darkAlpha: number;
};

const orbs: OrbSpec[] = [
  {
    cx: 0.18,
    cy: 0.14,
    rx: 0.08,
    ry: 0.06,
    speedX: 0.24,
    speedY: 0.19,
    phase: 0.4,
    radiusScale: 0.56,
    lightRgb: "0, 113, 227",
    lightAlpha: 0.12,
    darkRgb: "10, 132, 255",
    darkAlpha: 0.18,
  },
  {
    cx: 0.82,
    cy: 0.22,
    rx: 0.07,
    ry: 0.08,
    speedX: 0.18,
    speedY: 0.23,
    phase: 1.9,
    radiusScale: 0.52,
    lightRgb: "175, 82, 222",
    lightAlpha: 0.095,
    darkRgb: "191, 90, 242",
    darkAlpha: 0.15,
  },
  {
    cx: 0.62,
    cy: 0.78,
    rx: 0.09,
    ry: 0.06,
    speedX: 0.21,
    speedY: 0.16,
    phase: 3.5,
    radiusScale: 0.54,
    lightRgb: "94, 92, 230",
    lightAlpha: 0.08,
    darkRgb: "94, 92, 230",
    darkAlpha: 0.14,
  },
  {
    cx: 0.28,
    cy: 0.82,
    rx: 0.06,
    ry: 0.07,
    speedX: 0.15,
    speedY: 0.21,
    phase: 5.1,
    radiusScale: 0.46,
    lightRgb: "255, 149, 0",
    lightAlpha: 0.065,
    darkRgb: "48, 209, 88",
    darkAlpha: 0.09,
  },
];

function syncTheme() {
  const root = document.documentElement;
  const nextDark = root.classList.contains("dark") || root.getAttribute("theme-mode") === "dark";
  if (nextDark !== isDark) {
    isDark = nextDark;
    draw();
  }
}

function resize() {
  const canvas = silkCanvas.value;
  if (!canvas || !ctx) return;
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  if (!width || !height) return;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = true;
  syncLoop();
}

function draw() {
  if (!ctx || !width || !height) return;
  ctx.clearRect(0, 0, width, height);

  const maxDim = Math.max(width, height);
  const scrollShift = Math.min(props.scrollTop * 0.18, height * 0.32);

  for (const orb of orbs) {
    const ox =
      (orb.cx + Math.sin(elapsed * orb.speedX + orb.phase) * orb.rx + (pointer.x - 0.5) * 0.045) * width;
    const oy =
      (orb.cy + Math.cos(elapsed * orb.speedY + orb.phase) * orb.ry + (pointer.y - 0.5) * 0.045) * height -
      scrollShift * 0.35;
    const r = maxDim * orb.radiusScale;
    const rgb = isDark ? orb.darkRgb : orb.lightRgb;
    const alpha = isDark ? orb.darkAlpha : orb.lightAlpha;

    const grad = ctx.createRadialGradient(ox, oy, 0, ox, oy, r);
    grad.addColorStop(0, `rgba(${rgb}, ${alpha})`);
    grad.addColorStop(0.52, `rgba(${rgb}, ${(alpha * 0.42).toFixed(4)})`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  // Subtle interactive Cupertino specular halo following cursor
  const px = pointer.x * width;
  const py = pointer.y * height;
  const pr = Math.min(width, height) * 0.36;
  const pGrad = ctx.createRadialGradient(px, py, 0, px, py, pr);
  const pRgb = isDark ? "56, 152, 255" : "0, 113, 227";
  const pAlpha = isDark ? 0.075 : 0.055;
  pGrad.addColorStop(0, `rgba(${pRgb}, ${pAlpha})`);
  pGrad.addColorStop(1, `rgba(${pRgb}, 0)`);
  ctx.fillStyle = pGrad;
  ctx.fillRect(0, 0, width, height);
}

function tick(ts: number) {
  rafId = 0;
  if (events.signal.aborted || document.hidden || reducedMotion?.matches || !width || !height) return;
  if (!lastTs || ts - lastTs >= 1000 / 30) {
    const dt = lastTs ? Math.min((ts - lastTs) / 1000, 0.08) : 0;
    elapsed += dt;
    lastTs = ts;
    pointer.x += (pointer.targetX - pointer.x) * 0.07;
    pointer.y += (pointer.targetY - pointer.y) * 0.07;
    draw();
  }
  rafId = requestAnimationFrame(tick);
}

function syncLoop() {
  cancelAnimationFrame(rafId);
  rafId = 0;
  lastTs = 0;
  draw();
  if (width && height && !document.hidden && !reducedMotion?.matches && !events.signal.aborted) {
    rafId = requestAnimationFrame(tick);
  }
}

watch(() => props.scrollTop, () => draw());

onMounted(() => {
  const canvas = silkCanvas.value;
  if (!canvas) return;
  ctx = canvas.getContext("2d");
  if (!ctx) return;
  reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  syncTheme();
  resize();

  resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);

  themeObserver = new MutationObserver(syncTheme);
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class", "theme-mode", "style"],
  });

  const opts = { passive: true, signal: events.signal };
  window.addEventListener(
    "pointermove",
    (ev) => {
      if (ev.pointerType === "touch" || reducedMotion?.matches || !width || !height) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        pointer.targetX = Math.min(1, Math.max(0, (ev.clientX - rect.left) / rect.width));
        pointer.targetY = Math.min(1, Math.max(0, (ev.clientY - rect.top) / rect.height));
      }
    },
    opts,
  );
  document.addEventListener("visibilitychange", syncLoop, opts);
  reducedMotion.addEventListener("change", syncLoop, opts);
});

onBeforeUnmount(() => {
  events.abort();
  cancelAnimationFrame(rafId);
  resizeObserver?.disconnect();
  themeObserver?.disconnect();
});
</script>

<style lang="scss" scoped>
.appleSilkBackground {
  display: block;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
