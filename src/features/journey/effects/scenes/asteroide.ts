import {
  TAU,
  burst,
  drawStars,
  ease,
  flash,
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
  updateSparks,
  type Scene,
  type Spark,
} from "../canvas-kit";

/**
 * Asteroide — "Acreção": fragmentos de rocha chegam de todos os lados e grudam, formando um
 * corpo irregular. Um último impacto fecha a forma; depois ele gira devagar no escuro.
 */
const STONES = ["#a8a29e", "#78716c", "#d6a35c", "#b08968", "#c8b39b"] as const;
const SPARK_COLORS = ["#fde68a", "#fbbf24", "#f97316", "#ffffff"] as const;

const FINAL_HIT = 3300;
const ROCK_RADIUS = 0.13;

interface Fragment {
  spawn: number;
  travel: number;
  angle: number;
  curve: number;
  size: number;
  spin: number;
  color: string;
  shape: number[];
  big: boolean;
  landed: boolean;
}

interface Pebble {
  r: number;
  angle: number;
  speed: number;
  size: number;
}

export function createAsteroideScene(): Scene {
  const stars = makeStars(160);
  const sparks: Spark[] = [];

  // Contorno irregular e liso: soma de senos com fases sorteadas.
  const vertices = 30;
  const phases = [Math.random() * TAU, Math.random() * TAU, Math.random() * TAU];
  const outline = Array.from({ length: vertices }, (_, i) => {
    const a = (i / vertices) * TAU;
    return 1 + 0.1 * Math.sin(a * 2 + phases[0]) + 0.07 * Math.sin(a * 3 + phases[1]) + 0.04 * Math.sin(a * 5 + phases[2]);
  });
  const craters = Array.from({ length: 7 }, () => {
    const r = Math.sqrt(Math.random()) * 0.62;
    const a = Math.random() * TAU;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r, size: rand(0.07, 0.2) };
  });

  const count = 48;
  const fragments: Fragment[] = Array.from({ length: count }, (_, i) => {
    const p = i / count;
    return {
      // Chegadas aceleram com o tempo.
      spawn: 150 + Math.pow(p, 0.8) * 2300,
      travel: rand(650, 1000),
      angle: Math.random() * TAU,
      curve: rand(-0.6, 0.6),
      size: rand(0.008, 0.02),
      spin: rand(-0.006, 0.006),
      color: pick(STONES),
      shape: Array.from({ length: 6 }, () => rand(0.6, 1.2)),
      big: false,
      landed: false,
    };
  });
  fragments.push({
    spawn: FINAL_HIT - 900,
    travel: 900,
    angle: -2.4,
    curve: 0.35,
    size: 0.035,
    spin: 0.004,
    color: "#d6a35c",
    shape: Array.from({ length: 7 }, () => rand(0.7, 1.15)),
    big: true,
    landed: false,
  });

  const pebbles: Pebble[] = Array.from({ length: 10 }, () => ({
    r: rand(1.5, 2.4),
    angle: Math.random() * TAU,
    speed: rand(0.0003, 0.0007),
    size: rand(0.6, 1.6),
  }));

  let landed = 0;
  let shake = 0;

  return {
    revealAt: 3800,
    draw({ ctx, w, h, t, dt }) {
      const { cx, cy, unit, diag } = stage(w, h);
      drawStars(ctx, stars, w, h, t, 0.6 * span(t, 0, 1200));
      shake *= Math.exp(-dt / 120);

      const formed = landed / fragments.length;
      const R = unit * ROCK_RADIUS * (t >= FINAL_HIT ? 1 : lerp(0.12, 0.92, ease.outCubic(formed)));
      const rotation = t * 0.00011;

      ctx.globalCompositeOperation = "lighter";
      haze(ctx, "#f59e0b", cx, cy, R * 2.6, 0.14 + 0.1 * formed);
      ctx.globalCompositeOperation = "source-over";

      // Fragmentos em voo.
      for (const f of fragments) {
        if (f.landed || t < f.spawn) continue;
        const p = span(t, f.spawn, f.spawn + f.travel);
        const startR = diag * 0.62;
        const r = lerp(startR, R * 0.9, ease.inCubic(p));
        const a = f.angle + f.curve * (1 - p);
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;

        if (p >= 1) {
          f.landed = true;
          landed += 1;
          const out = { angle: f.angle, spread: 0.7 };
          burst(sparks, x, y, f.big ? 70 : 7, SPARK_COLORS, f.big ? [0.15, 0.7] : [0.05, 0.25], [0.6, 1.6], [300, 900], f.big ? undefined : out);
          shake = Math.max(shake, f.big ? 9 : 1.6);
          continue;
        }

        // Rastro.
        const trail = ctx.createLinearGradient(x, y, x + Math.cos(a) * unit * 0.12, y + Math.sin(a) * unit * 0.12);
        trail.addColorStop(0, `rgba(253, 186, 116, ${f.big ? 0.7 : 0.35})`);
        trail.addColorStop(1, "rgba(253, 186, 116, 0)");
        ctx.strokeStyle = trail;
        ctx.lineWidth = f.size * unit * (f.big ? 1.2 : 0.8);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a) * unit * 0.12, y + Math.sin(a) * unit * 0.12);
        ctx.stroke();

        drawPolygon(ctx, x, y, f.size * unit, f.shape, t * f.spin, f.color);
        if (f.big) glow(ctx, "#fbbf24", x, y, f.size * unit * 3, 0.6);
      }
      ctx.globalAlpha = 1;

      // A rocha.
      if (landed > 0) {
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i <= vertices; i++) {
          const k = i % vertices;
          const a = (k / vertices) * TAU + rotation;
          const px = cx + Math.cos(a) * R * outline[k];
          const py = cy + Math.sin(a) * R * outline[k];
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        const body = ctx.createRadialGradient(cx - R * 0.4, cy - R * 0.45, R * 0.05, cx, cy, R * 1.25);
        body.addColorStop(0, "#ead7b8");
        body.addColorStop(0.4, "#a88b6a");
        body.addColorStop(0.8, "#4a3c30");
        body.addColorStop(1, "#211a14");
        ctx.fillStyle = body;
        ctx.fill();
        ctx.clip();

        const craterAlpha = span(t, FINAL_HIT - 400, FINAL_HIT + 600);
        for (const c of craters) {
          const a = Math.atan2(c.y, c.x) + rotation;
          const d = Math.hypot(c.x, c.y) * R;
          const x = cx + Math.cos(a) * d;
          const y = cy + Math.sin(a) * d;
          const s = c.size * R;
          ctx.globalAlpha = craterAlpha * 0.55;
          ctx.fillStyle = "#2b231c";
          ctx.beginPath();
          ctx.ellipse(x, y, s, s * 0.85, rotation, 0, TAU);
          ctx.fill();
          ctx.globalAlpha = craterAlpha * 0.35;
          ctx.strokeStyle = "#f3e2c6";
          ctx.lineWidth = Math.max(0.6, s * 0.18);
          ctx.beginPath();
          ctx.ellipse(x, y, s, s * 0.85, rotation, Math.PI * 0.15, Math.PI * 1.05);
          ctx.stroke();
        }
        ctx.restore();
        ctx.globalAlpha = 1;

        // Luz de borda quente.
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = "rgba(251, 191, 36, 0.25)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, R * 1.02, Math.PI * 0.95, Math.PI * 1.6);
        ctx.stroke();
      }

      // Pedrinhas em órbita depois que a forma fecha.
      const settled = span(t, FINAL_HIT + 200, FINAL_HIT + 1400);
      ctx.globalCompositeOperation = "lighter";
      for (const p of pebbles) {
        p.angle += p.speed * dt;
        const x = cx + Math.cos(p.angle) * p.r * R;
        const y = cy + Math.sin(p.angle) * p.r * R * 0.35;
        const behind = Math.sin(p.angle) < 0 && Math.hypot(x - cx, (y - cy) / 0.35) < R * 1.05;
        if (!behind) glow(ctx, "#e7d3b0", x, y, p.size * 3, settled * 0.8);
      }

      // Impacto final.
      const hit = pulse(t, FINAL_HIT, 60, 900);
      haze(ctx, "#fde68a", cx, cy, R * 3, 0.5 * hit);
      const ring = span(t, FINAL_HIT, FINAL_HIT + 1200);
      if (ring > 0 && ring < 1) shockRing(ctx, "#fbbf24", cx, cy, R + ease.outCubic(ring) * unit * 0.6, 2, 1 - ring, 0.9);
      updateSparks(ctx, sparks, dt, 0.003);
      ctx.globalCompositeOperation = "source-over";
      flash(ctx, w, h, "#fff7ed", 0.45 * pulse(t, FINAL_HIT, 40, 500));

      return shake;
    },
  };
}

function drawPolygon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, shape: number[], rotation: number, color: string) {
  ctx.globalAlpha = 1;
  ctx.fillStyle = color;
  ctx.beginPath();
  shape.forEach((k, i) => {
    const a = (i / shape.length) * TAU + rotation;
    const px = x + Math.cos(a) * r * k;
    const py = y + Math.sin(a) * r * k;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fill();
}
