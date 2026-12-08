/** Utilitários de desenho das cenas de ascensão: easing, cores, brilhos e campo de estrelas. */

export interface SceneFrame {
  ctx: CanvasRenderingContext2D;
  /** Tamanho em pixels CSS. */
  w: number;
  h: number;
  /** Milissegundos desde o começo da cena. */
  t: number;
  /** Milissegundos desde o quadro anterior (limitado). */
  dt: number;
}

export interface Scene {
  /** Quando o cartão da classe aparece (ms). */
  revealAt: number;
  /** Desenha um quadro e devolve a amplitude do tremor da tela, em px. */
  draw(frame: SceneFrame): number;
}

export type SceneFactory = () => Scene;

export const TAU = Math.PI * 2;

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const rand = (min: number, max: number) => min + Math.random() * (max - min);
export const pick = <T>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];
/** Progresso 0–1 de `t` entre `start` e `end`. */
export const span = (t: number, start: number, end: number) => clamp01((t - start) / (end - start));
/** Aproximação de normal (média de três uniformes), boa para nuvens de partículas. */
export const gauss = () => (Math.random() + Math.random() + Math.random()) / 1.5 - 1;

export const ease = {
  outCubic: (p: number) => 1 - Math.pow(1 - p, 3),
  inCubic: (p: number) => p * p * p,
  inOutCubic: (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
  outExpo: (p: number) => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p)),
  inOutSine: (p: number) => -(Math.cos(Math.PI * p) - 1) / 2,
  outBack: (p: number) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
  },
};

/** Sobe rápido e decai devagar: 0 em `start`, 1 em `start + rise`, 0 em `start + rise + fall`. */
export function pulse(t: number, start: number, rise: number, fall: number): number {
  if (t < start) return 0;
  if (t < start + rise) return ease.outCubic((t - start) / rise);
  return Math.pow(1 - span(t, start + rise, start + rise + fall), 2);
}

export function hexToRgb(hex: string): [number, number, number] {
  const value = hex.replace("#", "");
  const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${clamp01(alpha)})`;
}

/** Mistura duas cores hex. */
export function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const p = clamp01(t);
  const r = Math.round(lerp(r1, r2, p));
  const g = Math.round(lerp(g1, g2, p));
  const bl = Math.round(lerp(b1, b2, p));
  return `#${((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1)}`;
}

/** Cor ao longo de uma escala de várias paradas (0–1). */
export function scale(stops: readonly string[], t: number): string {
  const p = clamp01(t) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(p));
  return mix(stops[i], stops[i + 1], p - i);
}

const sprites = new Map<string, HTMLCanvasElement>();

/**
 * Ponto de luz pré-renderizado (miolo branco, halo na cor). Desenhar com `drawImage` é bem mais
 * barato que `shadowBlur` ou gradiente por partícula.
 */
export function glowSprite(color: string): HTMLCanvasElement {
  const cached = sprites.get(color);
  if (cached) return cached;
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, "rgba(255, 255, 255, 1)");
    g.addColorStop(0.12, rgba(mix(color, "#ffffff", 0.5), 0.95));
    g.addColorStop(0.32, rgba(color, 0.45));
    g.addColorStop(0.62, rgba(color, 0.12));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  sprites.set(color, canvas);
  return canvas;
}

/** Desenha um ponto de luz de raio `r` (o halo vai até `r`). */
export function glow(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, r: number, alpha = 1) {
  if (alpha <= 0.002 || r <= 0.1) return;
  ctx.globalAlpha = clamp01(alpha);
  ctx.drawImage(glowSprite(color), x - r, y - r, r * 2, r * 2);
}

/** Halo grande e suave (gradiente radial que some na borda). */
export function haze(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, r: number, alpha: number) {
  if (alpha <= 0.002 || r <= 0.5) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(0.45, rgba(color, alpha * 0.4));
  g.addColorStop(1, rgba(color, 0));
  ctx.globalAlpha = 1;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** Anel de onda de choque (pode ser achatado e inclinado). */
export function shockRing(
  ctx: CanvasRenderingContext2D,
  color: string,
  x: number,
  y: number,
  radius: number,
  width: number,
  alpha: number,
  squash = 1,
  tilt = 0
) {
  if (alpha <= 0.002 || radius <= 0) return;
  ctx.globalAlpha = clamp01(alpha);
  ctx.strokeStyle = color;
  for (const [w, a] of [
    [width * 4, 0.18],
    [width, 1],
  ] as const) {
    ctx.globalAlpha = clamp01(alpha * a);
    ctx.lineWidth = Math.max(0.5, w);
    ctx.beginPath();
    ctx.ellipse(x, y, radius, radius * squash, tilt, 0, TAU);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Clarão que cobre a tela inteira. */
export function flash(ctx: CanvasRenderingContext2D, w: number, h: number, color: string, alpha: number) {
  if (alpha <= 0.002) return;
  ctx.globalAlpha = 1;
  ctx.fillStyle = rgba(color, alpha);
  ctx.fillRect(0, 0, w, h);
}

export interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
  warm: boolean;
}

/** Estrelas de fundo em coordenadas 0–1 da tela. */
export function makeStars(count: number): Star[] {
  return Array.from({ length: count }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: Math.random() < 0.08 ? rand(1, 1.6) : rand(0.3, 0.9),
    phase: Math.random() * TAU,
    speed: rand(0.0008, 0.003),
    warm: Math.random() < 0.25,
  }));
}

export function drawStars(ctx: CanvasRenderingContext2D, stars: Star[], w: number, h: number, t: number, alpha: number) {
  if (alpha <= 0) return;
  for (const s of stars) {
    const tw = 0.55 + 0.45 * Math.sin(t * s.speed + s.phase);
    ctx.globalAlpha = clamp01(alpha * tw);
    ctx.fillStyle = s.warm ? "#fde7c7" : "#e6e1ff";
    const size = s.r * 2;
    ctx.fillRect(s.x * w - s.r, s.y * h - s.r, size, size);
  }
  ctx.globalAlpha = 1;
}

/** Centro e unidade de medida das cenas: o objeto fica um pouco acima do meio, o cartão embaixo. */
export function stage(w: number, h: number) {
  const unit = Math.min(w, h * 0.85);
  return { cx: w / 2, cy: h * 0.33, unit, diag: Math.hypot(w, h) };
}

export interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  decay: number;
  size: number;
  color: string;
}

/** Faíscas radiais a partir de um ponto. Velocidades em px/ms. */
export function burst(
  into: Spark[],
  x: number,
  y: number,
  count: number,
  colors: readonly string[],
  speed: [number, number],
  size: [number, number],
  lifeMs: [number, number],
  direction?: { angle: number; spread: number }
) {
  for (let i = 0; i < count; i++) {
    const angle = direction ? direction.angle + gauss() * direction.spread : Math.random() * TAU;
    const v = rand(speed[0], speed[1]);
    into.push({
      x,
      y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: 1,
      decay: 1 / rand(lifeMs[0], lifeMs[1]),
      size: rand(size[0], size[1]),
      color: pick(colors),
    });
  }
}

/** Move e desenha faíscas com arrasto; remove as que apagaram. */
export function updateSparks(ctx: CanvasRenderingContext2D, sparks: Spark[], dt: number, drag = 0.0025) {
  const keep = Math.exp(-drag * dt);
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vx *= keep;
    s.vy *= keep;
    s.life -= s.decay * dt;
    if (s.life <= 0) {
      sparks.splice(i, 1);
      continue;
    }
    glow(ctx, s.color, s.x, s.y, s.size * 4, s.life);
  }
  ctx.globalAlpha = 1;
}
