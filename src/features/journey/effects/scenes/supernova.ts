import {
  TAU,
  drawStars,
  ease,
  flash,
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
 * Supernova — "Colapso": uma gigante vermelha instável despenca sobre si mesma até virar um
 * ponto branco-azulado e detona. Filamentos coloridos se espalham, viram nebulosa e, no centro,
 * fica um pulsar varrendo o espaço com dois feixes.
 */
const SHELL_COLORS = ["#67e8f9", "#22d3ee", "#f0abfc", "#e879f9", "#a78bfa", "#fde68a", "#ffffff"] as const;
const NEBULA_COLORS = ["#ec4899", "#14b8a6", "#8b5cf6", "#06b6d4", "#f472b6"] as const;

const COLLAPSE_START = 1300;
const DETONATE = 2300;
const GIANT_RADIUS = 0.16;

interface Shard {
  angle: number;
  speed: number;
  dist: number;
  prev: number;
  size: number;
  color: string;
  twinkle: number;
}

interface Cloud {
  angle: number;
  reach: number;
  size: number;
  color: string;
}

interface Infall {
  angle: number;
  dist: number;
}

export function createSupernovaScene(): Scene {
  const stars = makeStars(220);
  const shards: Shard[] = [];
  const filaments = Array.from({ length: 28 }, () => ({ angle: Math.random() * TAU, color: pick(SHELL_COLORS) }));
  for (const f of filaments) {
    for (let i = 0; i < 38; i++) {
      shards.push({
        angle: f.angle + gauss() * 0.09,
        speed: rand(0.5, 1.15),
        dist: 0,
        prev: 0,
        size: rand(0.6, 2),
        color: Math.random() < 0.8 ? f.color : "#ffffff",
        twinkle: Math.random() * TAU,
      });
    }
  }
  for (let i = 0; i < 320; i++) {
    shards.push({ angle: Math.random() * TAU, speed: rand(0.2, 0.9), dist: 0, prev: 0, size: rand(0.5, 1.4), color: pick(SHELL_COLORS), twinkle: Math.random() * TAU });
  }
  const clouds: Cloud[] = Array.from({ length: 9 }, (_, i) => ({
    angle: filaments[i * 3].angle,
    reach: rand(0.14, 0.32),
    size: rand(0.16, 0.3),
    color: pick(NEBULA_COLORS),
  }));
  const infall: Infall[] = Array.from({ length: 90 }, () => ({ angle: Math.random() * TAU, dist: rand(0.35, 0.8) }));

  return {
    revealAt: 3900,
    draw({ ctx, w, h, t, dt }) {
      const { cx, cy, unit, diag } = stage(w, h);
      drawStars(ctx, stars, w, h, t, 0.6 * span(t, 0, 1000) * (t < DETONATE ? 1 - 0.6 * span(t, COLLAPSE_START, DETONATE) : 1));

      // Escurece mais durante o colapso.
      const dark = span(t, COLLAPSE_START, DETONATE) * (1 - span(t, DETONATE, DETONATE + 300));
      flash(ctx, w, h, "#000000", 0.5 * dark);

      ctx.globalCompositeOperation = "lighter";

      if (t < DETONATE) {
        const collapse = ease.inCubic(span(t, COLLAPSE_START, DETONATE));
        const wobble = 1 + Math.sin(t * 0.021) * 0.035 * (1 - collapse) + Math.sin(t * 0.047) * 0.02;
        const R = unit * lerp(GIANT_RADIUS, 0.006, collapse) * wobble * ease.outCubic(span(t, 0, 500));
        const color = collapse < 0.5 ? "#ef4444" : "#bfdbfe";
        haze(ctx, collapse < 0.5 ? "#dc2626" : "#93c5fd", cx, cy, R * 3, 0.3 + collapse * 0.4);

        ctx.globalCompositeOperation = "source-over";
        const body = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(R, 1));
        body.addColorStop(0, collapse > 0.6 ? "#ffffff" : "#fecaca");
        body.addColorStop(0.7, color);
        body.addColorStop(1, collapse > 0.6 ? "#60a5fa" : "#7f1d1d");
        ctx.globalAlpha = 0.85 + Math.sin(t * 0.05) * 0.15 * (1 - collapse);
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(R, 1), 0, TAU);
        ctx.fill();
        ctx.globalCompositeOperation = "lighter";

        // Matéria caindo para dentro durante o colapso.
        if (t > COLLAPSE_START) {
          for (const f of infall) {
            f.dist = Math.max(0, f.dist - dt * 0.0004 * (1 + collapse * 4));
            const r = f.dist * unit;
            const x = cx + Math.cos(f.angle) * r;
            const y = cy + Math.sin(f.angle) * r;
            const tail = unit * 0.03 * (1 + collapse * 3);
            ctx.globalAlpha = 0.6;
            ctx.strokeStyle = "#bfdbfe";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + Math.cos(f.angle) * tail, y + Math.sin(f.angle) * tail);
            ctx.stroke();
          }
          glow(ctx, "#ffffff", cx, cy, unit * 0.03 * (0.5 + collapse), collapse);
        }
      } else {
        const since = t - DETONATE;
        const expand = ease.outExpo(span(since, 0, 2600));

        // Nebulosa remanescente.
        const nebula = span(since, 300, 2200);
        for (const c of clouds) {
          const d = c.reach * unit * expand * (1 + since * 0.00001);
          const breathe = 1 + Math.sin(t * 0.0012 + c.reach * 10) * 0.08;
          haze(ctx, c.color, cx + Math.cos(c.angle) * d, cy + Math.sin(c.angle) * d, c.size * unit * breathe, 0.16 * nebula);
        }

        // Casca de filamentos: rápida no começo, quase parada depois.
        const shellReach = unit * 0.62;
        for (const s of shards) {
          s.prev = s.dist;
          s.dist = s.speed * shellReach * expand + since * 0.000004 * unit * s.speed;
          const x = cx + Math.cos(s.angle) * s.dist;
          const y = cy + Math.sin(s.angle) * s.dist;
          const speed = s.dist - s.prev;
          const life = 0.35 + 0.65 * (1 - span(since, 1200, 5000));
          const tw = 0.7 + 0.3 * Math.sin(t * 0.005 + s.twinkle);
          if (speed > 2) {
            ctx.globalAlpha = life;
            ctx.strokeStyle = s.color;
            ctx.lineWidth = s.size;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(s.angle) * s.prev, cy + Math.sin(s.angle) * s.prev);
            ctx.lineTo(x, y);
            ctx.stroke();
          } else if (s.size > 1.4) {
            glow(ctx, s.color, x, y, s.size * 3, life * tw);
          } else {
            ctx.globalAlpha = life * tw;
            ctx.fillStyle = s.color;
            ctx.fillRect(x - s.size / 2, y - s.size / 2, s.size, s.size);
          }
        }

        // Onda de choque.
        const ring = span(since, 0, 1400);
        if (ring < 1) shockRing(ctx, "#e0f2fe", cx, cy, ease.outCubic(ring) * diag * 0.7, 4, (1 - ring) * 0.9);
        const ring2 = span(since, 180, 1900);
        if (ring2 > 0 && ring2 < 1) shockRing(ctx, "#f0abfc", cx, cy, ease.outCubic(ring2) * diag * 0.5, 2, (1 - ring2) * 0.6);

        // Pulsar: núcleo e dois feixes girando.
        const pulsar = span(since, 300, 1100);
        if (pulsar > 0) {
          const a = t * 0.0025;
          const len = unit * 0.55 * pulsar;
          for (const dir of [0, Math.PI]) {
            const ex = cx + Math.cos(a + dir) * len;
            const ey = cy + Math.sin(a + dir) * len * 0.6;
            const beam = ctx.createLinearGradient(cx, cy, ex, ey);
            beam.addColorStop(0, "rgba(224, 242, 254, 0.85)");
            beam.addColorStop(1, "rgba(103, 232, 249, 0)");
            ctx.globalAlpha = pulsar;
            ctx.strokeStyle = beam;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(ex, ey);
            ctx.stroke();
          }
          const beat = 0.75 + 0.25 * Math.sin(t * 0.02);
          glow(ctx, "#e0f2fe", cx, cy, unit * 0.035 * beat, pulsar);
          haze(ctx, "#67e8f9", cx, cy, unit * 0.09, 0.25 * pulsar);
        }
      }

      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      flash(ctx, w, h, "#ffffff", pulse(t, DETONATE, 30, 1000));

      if (t < COLLAPSE_START) return 1.5;
      if (t < DETONATE) return 1.5 + 4 * ease.inCubic(span(t, COLLAPSE_START, DETONATE));
      return 14 * Math.pow(1 - span(t, DETONATE, DETONATE + 1200), 2);
    },
  };
}
