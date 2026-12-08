import {
  TAU,
  drawStars,
  ease,
  glow,
  haze,
  makeStars,
  pulse,
  rand,
  shockRing,
  span,
  stage,
  type Scene,
} from "../canvas-kit";

/**
 * Lua — "Fase cheia": um disco escuro de borda prateada passa de lua nova a cheia. Na plenitude,
 * o halo floresce, ondas de maré se espalham e a lua ganha uma órbita própria.
 */
const PHASE_START = 900;
const PHASE_END = 3900;
const FULL_AT = PHASE_END;
const MOON_RADIUS = 0.15;

interface Dust {
  x: number;
  y: number;
  vy: number;
  size: number;
  born: number;
  life: number;
}

export function createLuaScene(): Scene {
  const stars = makeStars(220);
  const texture = makeMoonTexture(512);
  const dust: Dust[] = [];

  return {
    revealAt: 4200,
    draw({ ctx, w, h, t, dt }) {
      const { cx, cy, unit } = stage(w, h);
      drawStars(ctx, stars, w, h, t, 0.75 * span(t, 0, 1400));

      const appear = ease.outCubic(span(t, 0, 1100));
      const R = unit * MOON_RADIUS * (0.86 + 0.14 * appear);
      const lit = ease.inOutSine(span(t, PHASE_START, PHASE_END));
      const breathe = 1 + Math.sin(t * 0.0014) * 0.04;

      // Halo.
      ctx.globalCompositeOperation = "lighter";
      haze(ctx, "#c7d2fe", cx, cy, R * 3.2 * breathe, 0.1 + 0.16 * lit);
      haze(ctx, "#e2e8f0", cx, cy, R * 1.7, 0.1 + 0.18 * lit);
      ctx.globalCompositeOperation = "source-over";

      // Órbita própria: a metade de trás vai antes do disco, que a encobre.
      const full = span(t, FULL_AT, FULL_AT + 1200);
      if (full > 0) {
        ctx.globalCompositeOperation = "lighter";
        drawOrbit(ctx, cx, cy, R, t, full, "back");
        ctx.globalCompositeOperation = "source-over";
      }

      // Disco com textura + sombra da fase.
      ctx.save();
      ctx.globalAlpha = appear;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.clip();
      ctx.drawImage(texture, cx - R, cy - R, R * 2, R * 2);
      drawPhaseShadow(ctx, cx, cy, R, lit);
      ctx.restore();

      // Borda prateada do lado iluminado (aparece já na lua nova).
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = appear * (0.55 - 0.35 * lit);
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, R, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();

      // Plenitude: clarão, ondas de maré e poeira prateada subindo.
      const bloom = pulse(t, FULL_AT, 250, 1600);
      haze(ctx, "#f8fafc", cx, cy, R * 2.6, 0.45 * bloom);
      for (let i = 0; i < 3; i++) {
        const ring = span(t, FULL_AT + i * 260, FULL_AT + i * 260 + 2000);
        if (ring > 0 && ring < 1) {
          shockRing(ctx, "#cbd5e1", cx, cy + R * 0.2, R * (1.15 + ease.outCubic(ring) * 2.4), 1.2, (1 - ring) * 0.7, 0.32);
        }
      }

      if (t > FULL_AT && Math.random() < dt * 0.02) {
        const a = Math.random() * TAU;
        dust.push({ x: Math.cos(a) * R * rand(0.4, 1.3), y: Math.sin(a) * R * rand(0.2, 1.1), vy: -rand(0.006, 0.02), size: rand(0.6, 1.6), born: t, life: rand(1800, 3200) });
      }
      for (let i = dust.length - 1; i >= 0; i--) {
        const d = dust[i];
        const age = (t - d.born) / d.life;
        if (age >= 1) {
          dust.splice(i, 1);
          continue;
        }
        d.y += d.vy * dt;
        glow(ctx, "#e2e8f0", cx + d.x, cy + d.y, d.size * 3.5, Math.sin(age * Math.PI) * 0.8);
      }

      // Metade da frente da órbita e o satélite quando passa na frente.
      if (full > 0) {
        drawOrbit(ctx, cx, cy, R, t, full, "front");
      }

      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      return 0;
    },
  };
}

const ORBIT_TILT = -0.22;

/** Órbita inclinada com um satélite de luz; desenha a metade de trás ou a da frente. */
function drawOrbit(ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number, t: number, alpha: number, half: "back" | "front") {
  const rx = R * 1.85;
  const ry = R * 0.42;
  const back = half === "back";
  ctx.globalAlpha = alpha * 0.28;
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1;
  ctx.beginPath();
  // Ângulos de π a 2π ficam acima do centro (atrás); de 0 a π, abaixo (na frente).
  ctx.ellipse(cx, cy, rx, ry, ORBIT_TILT, back ? Math.PI : 0, back ? TAU : Math.PI);
  ctx.stroke();

  const a = t * 0.0011;
  if (Math.sin(a) < 0 !== back) return;
  const lx = Math.cos(a) * rx;
  const ly = Math.sin(a) * ry;
  const x = cx + lx * Math.cos(ORBIT_TILT) - ly * Math.sin(ORBIT_TILT);
  const y = cy + lx * Math.sin(ORBIT_TILT) + ly * Math.cos(ORBIT_TILT);
  glow(ctx, "#ffffff", x, y, 6, alpha);
}

/**
 * Sombra da fase com luz vinda da direita. `lit` 0 = lua nova, 1 = cheia. O terminador é uma
 * elipse que vai de um lado (crescente) ao outro (gibosa).
 */
function drawPhaseShadow(ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number, lit: number) {
  if (lit >= 0.999) return;
  const rx = R * Math.abs(1 - 2 * lit);
  ctx.globalAlpha = 0.93;
  ctx.fillStyle = "#06050d";
  ctx.beginPath();
  ctx.arc(cx, cy, R + 1, Math.PI / 2, (Math.PI * 3) / 2);
  ctx.ellipse(cx, cy, Math.max(rx, 0.01), R + 1, 0, -Math.PI / 2, Math.PI / 2, lit >= 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

function makeMoonTexture(size: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const c = size / 2;

  const base = ctx.createRadialGradient(c * 0.8, c * 0.75, size * 0.05, c, c, c);
  base.addColorStop(0, "#f1f5f9");
  base.addColorStop(0.6, "#cbd5e1");
  base.addColorStop(1, "#7c8799");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // Mares (manchas escuras grandes).
  for (let i = 0; i < 6; i++) {
    const x = rand(0.2, 0.8) * size;
    const y = rand(0.2, 0.8) * size;
    const r = rand(0.08, 0.2) * size;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(71, 85, 105, 0.35)");
    g.addColorStop(1, "rgba(71, 85, 105, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Granulado.
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(30,41,59,0.06)";
    ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }

  // Crateras com borda clara embaixo e escura em cima.
  for (let i = 0; i < 46; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = Math.pow(Math.random(), 2.2) * size * 0.07 + size * 0.006;
    ctx.fillStyle = "rgba(51, 65, 85, 0.28)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
    ctx.lineWidth = Math.max(1, r * 0.18);
    ctx.beginPath();
    ctx.arc(x, y, r, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
    ctx.strokeStyle = "rgba(15, 23, 42, 0.3)";
    ctx.beginPath();
    ctx.arc(x, y, r, 1.1 * Math.PI, 1.9 * Math.PI);
    ctx.stroke();
  }
  return canvas;
}
