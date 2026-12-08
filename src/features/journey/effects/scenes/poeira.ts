import {
  TAU,
  drawStars,
  ease,
  gauss,
  glow,
  haze,
  lerp,
  makeStars,
  pick,
  pulse,
  rand,
  shockRing,
  span,
  stage,
  type Scene,
} from "../canvas-kit";

/**
 * Poeira Estelar — "Despertar": partículas soltas vagam pelo escuro e, aos poucos, são puxadas
 * para um redemoinho que vira uma pequena nebulosa.
 */
const COLORS = ["#ffffff", "#f3e8ff", "#e9d5ff", "#c4b5fd", "#a78bfa", "#8b5cf6"] as const;

const GATHER_START = 1600;
const GATHER_END = 4300;
const PULSE_AT = 4200;

interface Mote {
  /** Posição livre, relativa ao centro, em unidades da cena. */
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Lugar na nebulosa: raio (unidades) e ângulo inicial. */
  homeR: number;
  homeA: number;
  spin: number;
  size: number;
  color: string;
  phase: number;
  delay: number;
}

export function createPoeiraScene(): Scene {
  const stars = makeStars(140);
  const motes: Mote[] = Array.from({ length: 460 }, () => {
    const homeR = Math.abs(gauss()) * 0.17 + 0.01;
    return {
      x: rand(-0.9, 0.9),
      y: rand(-0.55, 0.75),
      vx: rand(-1, 1) * 0.00002,
      vy: rand(-1, 1) * 0.00002,
      homeR,
      homeA: Math.random() * TAU,
      spin: 0.00028 / Math.sqrt(homeR + 0.04),
      size: Math.random() < 0.1 ? rand(1.6, 2.6) : rand(0.6, 1.5),
      color: pick(COLORS),
      phase: Math.random() * TAU,
      delay: Math.random() * 900,
    };
  });

  return {
    revealAt: 4500,
    draw({ ctx, w, h, t, dt }) {
      const { cx, cy, unit } = stage(w, h);
      drawStars(ctx, stars, w, h, t, 0.5 * span(t, 0, 1500));

      const gather = ease.inOutCubic(span(t, GATHER_START, GATHER_END));
      const nebula = span(t, 2600, 4800);
      const breathe = 1 + Math.sin(t * 0.0016) * 0.06;

      ctx.globalCompositeOperation = "lighter";
      haze(ctx, "#7c3aed", cx, cy, unit * 0.34 * breathe, 0.22 * nebula);
      haze(ctx, "#c4b5fd", cx, cy, unit * 0.14 * breathe, 0.2 * nebula);

      for (const m of motes) {
        // Deriva livre com um leve tremor (movimento browniano).
        m.vx += rand(-1, 1) * 0.0000012 * dt;
        m.vy += rand(-1, 1) * 0.0000012 * dt;
        m.vx *= 0.995;
        m.vy *= 0.995;
        m.x += m.vx * dt;
        m.y += m.vy * dt;

        const angle = m.homeA + t * m.spin;
        const tx = Math.cos(angle) * m.homeR;
        const ty = Math.sin(angle) * m.homeR * 0.82;

        // Puxa em espiral: o ângulo gira mais enquanto a partícula viaja.
        const r0 = Math.hypot(m.x, m.y);
        const a0 = Math.atan2(m.y, m.x);
        const swirl = gather * (1 - gather) * 2.4;
        const r = lerp(r0, Math.hypot(tx, ty), gather);
        const a = a0 + angleDelta(a0, Math.atan2(ty, tx)) * gather + swirl;

        const x = cx + Math.cos(a) * r * unit;
        const y = cy + Math.sin(a) * r * unit;
        const fadeIn = span(t, m.delay, m.delay + 900);
        const twinkle = 0.55 + 0.45 * Math.sin(t * 0.004 + m.phase);
        glow(ctx, m.color, x, y, m.size * (3 + gather * 1.5), fadeIn * twinkle * (0.5 + gather * 0.5));
      }

      // Pulso de nascimento.
      const p = pulse(t, PULSE_AT, 220, 1400);
      haze(ctx, "#f5f3ff", cx, cy, unit * 0.12, 0.55 * p);
      const ring = span(t, PULSE_AT, PULSE_AT + 1600);
      if (ring > 0 && ring < 1) {
        shockRing(ctx, "#c4b5fd", cx, cy, unit * (0.06 + ease.outCubic(ring) * 0.55), 1.6, (1 - ring) * 0.8, 0.82);
      }
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      return 0;
    },
  };
}

function angleDelta(from: number, to: number): number {
  let d = (to - from) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}
