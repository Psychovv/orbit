import {
  TAU,
  burst,
  drawStars,
  ease,
  flash,
  glow,
  haze,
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
 * Estrela — "Ignição": uma nuvem de gás se contrai e esquenta (vermelho → laranja → amarelo).
 * O núcleo pulsa cada vez mais rápido até acender: clarão, raios, reflexo de lente e vento solar.
 */
const HEAT = ["#450a0a", "#991b1b", "#ea580c", "#f59e0b", "#fde68a", "#fffbeb"] as const;
const IGNITION = 2900;
const STAR_RADIUS = 0.075;

interface Gas {
  r: number;
  angle: number;
  spin: number;
  size: number;
  heatBias: number;
}

interface Ray {
  angle: number;
  length: number;
  width: number;
  phase: number;
}

interface Wind {
  angle: number;
  r: number;
  speed: number;
  size: number;
}

export function createEstrelaScene(): Scene {
  const stars = makeStars(180);
  const sparks: Spark[] = [];
  const gas: Gas[] = Array.from({ length: 520 }, () => ({
    r: rand(0.12, 0.62),
    angle: Math.random() * TAU,
    spin: rand(0.0002, 0.0006),
    size: rand(0.6, 1.8),
    heatBias: rand(-0.15, 0.15),
  }));
  const rays: Ray[] = Array.from({ length: 16 }, (_, i) => ({
    angle: (i / 16) * TAU + rand(-0.08, 0.08),
    length: i % 2 === 0 ? rand(3.2, 4.6) : rand(1.8, 2.6),
    width: rand(0.12, 0.22),
    phase: Math.random() * TAU,
  }));
  const wind: Wind[] = [];
  let ignited = false;

  return {
    revealAt: 3300,
    draw({ ctx, w, h, t, dt }) {
      const { cx, cy, unit } = stage(w, h);
      drawStars(ctx, stars, w, h, t, 0.55 * span(t, 0, 1200));
      const collapse = span(t, 0, IGNITION);
      const heat = ease.inCubic(collapse);
      const R = unit * STAR_RADIUS * ease.outBack(span(t, IGNITION, IGNITION + 700));

      ctx.globalCompositeOperation = "lighter";

      // Nuvem se contraindo.
      if (t < IGNITION + 600) {
        const fade = 1 - span(t, IGNITION, IGNITION + 600);
        for (const g of gas) {
          g.angle += g.spin * dt * (1 + heat * 5);
          const r = g.r * (1 - 0.92 * ease.inCubic(collapse)) * unit;
          const x = cx + Math.cos(g.angle) * r;
          const y = cy + Math.sin(g.angle) * r * 0.85;
          const color = scale(HEAT, Math.min(1, heat * 0.9 + g.heatBias + 0.1));
          glow(ctx, color, x, y, g.size * (3 + heat * 2), (0.25 + heat * 0.6) * span(t, 0, 800) * fade);
        }
      }

      // Núcleo batendo como um coração.
      if (t < IGNITION + 200) {
        const beat = Math.pow(Math.max(0, Math.sin(t * (0.004 + heat * 0.02))), 6);
        const core = unit * (0.012 + 0.03 * heat) * (1 + beat * 0.4);
        haze(ctx, scale(HEAT, 0.4 + heat * 0.6), cx, cy, core * 5, 0.25 + 0.35 * heat);
        glow(ctx, "#fff7ed", cx, cy, core * 2.5, 0.4 + 0.6 * heat);
      }

      if (t >= IGNITION && !ignited) {
        ignited = true;
        burst(sparks, cx, cy, 130, ["#fffbeb", "#fde68a", "#fbbf24", "#fb923c"], [0.12, 0.75], [0.6, 1.8], [500, 1400]);
      }

      if (R > 0) {
        const flicker = 1 + Math.sin(t * 0.011) * 0.03 + Math.sin(t * 0.027) * 0.02;
        haze(ctx, "#f59e0b", cx, cy, R * 6 * flicker, 0.22);
        haze(ctx, "#fde68a", cx, cy, R * 2.6 * flicker, 0.5);

        // Raios.
        const rayGrow = ease.outExpo(span(t, IGNITION, IGNITION + 900));
        for (const ray of rays) {
          const a = ray.angle + t * 0.00004;
          const len = R * ray.length * rayGrow * (0.85 + 0.15 * Math.sin(t * 0.003 + ray.phase));
          const half = ray.width * R;
          const ex = cx + Math.cos(a) * len;
          const ey = cy + Math.sin(a) * len;
          const nx = -Math.sin(a) * half;
          const ny = Math.cos(a) * half;
          const g = ctx.createLinearGradient(cx, cy, ex, ey);
          g.addColorStop(0, "rgba(255, 247, 237, 0.55)");
          g.addColorStop(0.35, "rgba(253, 230, 138, 0.22)");
          g.addColorStop(1, "rgba(251, 191, 36, 0)");
          ctx.globalAlpha = 1;
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(cx + nx, cy + ny);
          ctx.lineTo(ex, ey);
          ctx.lineTo(cx - nx, cy - ny);
          ctx.closePath();
          ctx.fill();
        }

        // Reflexo de lente: risco horizontal e "fantasmas" na diagonal.
        ctx.globalAlpha = 0.55 * rayGrow;
        const streak = ctx.createLinearGradient(cx - R * 9, cy, cx + R * 9, cy);
        streak.addColorStop(0, "rgba(253, 230, 138, 0)");
        streak.addColorStop(0.5, "rgba(255, 251, 235, 0.9)");
        streak.addColorStop(1, "rgba(253, 230, 138, 0)");
        ctx.fillStyle = streak;
        ctx.fillRect(cx - R * 9, cy - R * 0.04, R * 18, R * 0.08);
        const ghosts = [
          [0.9, 0.35, "#fbbf24"],
          [1.6, 0.18, "#a78bfa"],
          [2.4, 0.5, "#38bdf8"],
          [3.1, 0.22, "#f472b6"],
        ] as const;
        for (const [d, size, color] of ghosts) {
          haze(ctx, color, cx + d * R * 2.2, cy + d * R * 1.3, R * size * 2.2, 0.16 * rayGrow);
        }

        // Disco da estrela.
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
        const body = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
        body.addColorStop(0, "#ffffff");
        body.addColorStop(0.55, "#fef3c7");
        body.addColorStop(0.85, "#fcd34d");
        body.addColorStop(1, "#f59e0b");
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, TAU);
        ctx.fill();
        ctx.globalCompositeOperation = "lighter";

        // Vento solar.
        if (Math.random() < dt * 0.06) wind.push({ angle: Math.random() * TAU, r: 1, speed: rand(0.0006, 0.0016), size: rand(0.6, 1.4) });
        for (let i = wind.length - 1; i >= 0; i--) {
          const p = wind[i];
          p.r += p.speed * dt * 2;
          if (p.r > 7) {
            wind.splice(i, 1);
            continue;
          }
          glow(ctx, "#fde68a", cx + Math.cos(p.angle) * p.r * R, cy + Math.sin(p.angle) * p.r * R, p.size * 3, 1 - p.r / 7);
        }
      }

      const ring = span(t, IGNITION, IGNITION + 1300);
      if (ring > 0 && ring < 1) shockRing(ctx, "#fde68a", cx, cy, unit * (0.05 + ease.outCubic(ring) * 0.75), 2.4, (1 - ring) * 0.9);
      updateSparks(ctx, sparks, dt, 0.0022);

      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      flash(ctx, w, h, "#fffbeb", 0.85 * pulse(t, IGNITION, 50, 700));

      const rumble = t < IGNITION ? 3 * ease.inCubic(span(t, IGNITION - 900, IGNITION)) : 7 * (1 - span(t, IGNITION, IGNITION + 700));
      return rumble;
    },
  };
}
