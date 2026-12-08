import {
  TAU,
  burst,
  drawStars,
  ease,
  flash,
  haze,
  lerp,
  makeStars,
  pulse,
  rand,
  scale,
  shockRing,
  span,
  stage,
  updateSparks,
  type Scene,
  type Spark,
} from "../canvas-kit";

/**
 * Gigante Vermelha — "Expansão": uma estrela amarela incha e esfria até um vermelho profundo,
 * com a superfície fervendo em células de convecção e camadas de gás se desprendendo. Um pulso
 * pesado sacode a tela e espalha brasas.
 */
const COOLING = ["#fef3c7", "#fde68a", "#fb923c", "#ef4444", "#dc2626", "#b91c1c"] as const;
const EMBERS = ["#fecaca", "#fca5a5", "#f87171", "#fb923c", "#fbbf24"] as const;

const SWELL_START = 800;
const SWELL_END = 3300;
const BOOM = 3300;
const START_RADIUS = 0.045;
const END_RADIUS = 0.17;

interface Cell {
  r: number;
  angle: number;
  size: number;
  drift: number;
  phase: number;
}

interface Shell {
  born: number;
}

export function createGiganteScene(): Scene {
  const stars = makeStars(170);
  const sparks: Spark[] = [];
  const cells: Cell[] = Array.from({ length: 70 }, () => ({
    r: Math.sqrt(Math.random()) * 0.95,
    angle: Math.random() * TAU,
    size: rand(0.12, 0.32),
    drift: rand(-0.00012, 0.00012),
    phase: Math.random() * TAU,
  }));
  const shells: Shell[] = [];
  let lastShell = 0;
  let boomed = false;

  return {
    revealAt: 3800,
    draw({ ctx, w, h, t, dt }) {
      const { cx, cy, unit } = stage(w, h);
      drawStars(ctx, stars, w, h, t, 0.5 * span(t, 0, 1000));

      const swell = ease.inOutCubic(span(t, SWELL_START, SWELL_END));
      const boom = span(t, BOOM, BOOM + 900);
      // Passa do tamanho no pulso e volta, depois respira devagar.
      const overshoot = boom > 0 ? Math.sin(boom * Math.PI) * 0.12 * (1 - boom * 0.5) : 0;
      const breathe = t > BOOM ? Math.sin((t - BOOM) * 0.002) * 0.03 : Math.sin(t * 0.006) * 0.015 * swell;
      const R = unit * lerp(START_RADIUS, END_RADIUS, swell) * (1 + overshoot + breathe) * ease.outCubic(span(t, 0, 600));
      const surface = scale(COOLING, swell);

      ctx.globalCompositeOperation = "lighter";
      haze(ctx, surface, cx, cy, R * 3.4, 0.2 + 0.12 * swell);
      haze(ctx, "#7f1d1d", cx, cy, R * 5, 0.18 * swell);

      // Camadas de gás se desprendendo durante o inchaço e depois do pulso.
      if (t > SWELL_START && t - lastShell > 650) {
        lastShell = t;
        shells.push({ born: t });
      }
      for (let i = shells.length - 1; i >= 0; i--) {
        const age = (t - shells[i].born) / 2600;
        if (age >= 1) {
          shells.splice(i, 1);
          continue;
        }
        shockRing(ctx, surface, cx, cy, R * (1 + ease.outCubic(age) * 1.4), 1.2 + R * 0.02, (1 - age) * 0.28 * swell);
      }

      // Disco com escurecimento de borda.
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      const body = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
      body.addColorStop(0, scale(COOLING, swell * 0.6));
      body.addColorStop(0.7, surface);
      body.addColorStop(1, scale(["#f59e0b", "#7f1d1d", "#450a0a"], swell));
      ctx.fillStyle = body;
      ctx.fill();
      ctx.clip();

      // Convecção: manchas claras que vagam e pulsam.
      ctx.globalCompositeOperation = "lighter";
      const cellColor = scale(["#fef9c3", "#fdba74", "#fb923c"], swell);
      for (const c of cells) {
        c.angle += c.drift * dt;
        const pulseSize = 1 + Math.sin(t * 0.0018 + c.phase) * 0.25;
        const x = cx + Math.cos(c.angle) * c.r * R;
        const y = cy + Math.sin(c.angle) * c.r * R;
        const size = c.size * R * pulseSize;
        const g = ctx.createRadialGradient(x, y, 0, x, y, size);
        g.addColorStop(0, cellColor + "55");
        g.addColorStop(1, cellColor + "00");
        ctx.fillStyle = g;
        ctx.fillRect(x - size, y - size, size * 2, size * 2);
      }
      ctx.restore();

      // Coroa vermelha.
      ctx.globalCompositeOperation = "lighter";
      const corona = ctx.createRadialGradient(cx, cy, R * 0.92, cx, cy, R * 1.35);
      corona.addColorStop(0, "rgba(248, 113, 113, 0.45)");
      corona.addColorStop(1, "rgba(220, 38, 38, 0)");
      ctx.fillStyle = corona;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.35, 0, TAU);
      ctx.fill();

      // O pulso.
      if (t >= BOOM && !boomed) {
        boomed = true;
        for (let i = 0; i < 160; i++) {
          const a = Math.random() * TAU;
          burst(sparks, cx + Math.cos(a) * R, cy + Math.sin(a) * R, 1, EMBERS, [0.08, 0.45], [0.7, 2], [900, 2200], { angle: a, spread: 0.25 });
        }
      }
      if (t > BOOM + 400 && Math.random() < dt * 0.03) {
        const a = Math.random() * TAU;
        burst(sparks, cx + Math.cos(a) * R, cy + Math.sin(a) * R, 1, EMBERS, [0.02, 0.07], [0.6, 1.4], [1500, 2800], { angle: a, spread: 0.3 });
      }
      const wave = span(t, BOOM, BOOM + 1500);
      if (wave > 0 && wave < 1) shockRing(ctx, "#f87171", cx, cy, R + ease.outCubic(wave) * unit * 0.7, 3.5, (1 - wave) * 0.85);
      updateSparks(ctx, sparks, dt, 0.0018);

      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      flash(ctx, w, h, "#dc2626", 0.3 * pulse(t, BOOM, 80, 900));

      const rumble = t < BOOM ? 3.5 * swell : 10 * (1 - span(t, BOOM, BOOM + 1100));
      return rumble;
    },
  };
}
