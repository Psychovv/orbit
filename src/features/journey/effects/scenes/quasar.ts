import { RANKS } from "../../domain/ranks";
import {
  TAU,
  burst,
  ease,
  flash,
  glow,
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
 * Quasar — "O ápice": as estrelas se curvam para o centro. Sete luzes, uma para cada classe já
 * vencida, aparecem em roda e descem em espiral deixando rastros. Quando se fundem nasce um
 * buraco negro com disco de acreção dourado, anel de fótons e dois jatos relativísticos.
 */
const TRIBUTE = RANKS.slice(0, 7).map((rank) => (rank.id === "lua" ? "#e2e8f0" : rank.color));
const DISK = ["#ffffff", "#fef3c7", "#fde68a", "#fbbf24", "#f97316", "#a78bfa", "#6d28d9"] as const;

const ORBS_START = 900;
const MERGE = 3600;
const JETS = 4300;
const HOLE_RADIUS = 0.052;
const TILT = -0.28;
const FLAT = 0.24;

interface Orb {
  color: string;
  angle: number;
  appear: number;
  trail: { x: number; y: number }[];
}

interface DiskParticle {
  r: number;
  angle: number;
  size: number;
}

interface Knot {
  dir: 1 | -1;
  d: number;
  speed: number;
  offset: number;
  size: number;
}

export function createQuasarScene(): Scene {
  const stars = makeStars(260).map((s) => ({ ...s, angle: Math.random() * TAU, dist: rand(0.08, 0.75) }));
  const sparks: Spark[] = [];
  const orbs: Orb[] = TRIBUTE.map((color, i) => ({
    color,
    angle: (i / TRIBUTE.length) * TAU - Math.PI / 2,
    appear: ORBS_START + i * 140,
    trail: [],
  }));
  const disk: DiskParticle[] = Array.from({ length: 1100 }, () => ({
    r: 1.3 + Math.pow(Math.random(), 1.4) * 3.2,
    angle: Math.random() * TAU,
    size: rand(0.6, 1.8),
  }));
  const knots: Knot[] = [];
  let merged = false;
  let launched = false;

  const cos = Math.cos(TILT);
  const sin = Math.sin(TILT);

  return {
    revealAt: 4800,
    draw({ ctx, w, h, t, dt }) {
      const { cx, cy, unit, diag } = stage(w, h);
      flash(ctx, w, h, "#000000", 0.55 * span(t, 0, 1200));

      // Estrelas sendo puxadas: giram mais perto do centro e viram arcos.
      const pull = span(t, 300, MERGE);
      ctx.globalCompositeOperation = "lighter";
      for (const s of stars) {
        const omega = 0.00005 / (s.dist + 0.05);
        s.angle += omega * dt * (1 + pull * 3);
        const r = s.dist * diag * 0.55;
        const arc = Math.min(0.5, omega * 900 * (0.3 + pull));
        ctx.globalAlpha = (0.35 + 0.4 * Math.sin(t * s.speed + s.phase)) * span(t, 0, 900);
        ctx.strokeStyle = s.warm ? "#fde7c7" : "#e6e1ff";
        ctx.lineWidth = s.r;
        ctx.beginPath();
        ctx.arc(cx, cy, r, s.angle, s.angle + arc);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // As sete luzes descendo em espiral.
      if (!merged) {
        for (const orb of orbs) {
          if (t < orb.appear) continue;
          const born = ease.outBack(span(t, orb.appear, orb.appear + 500));
          const fall = ease.inCubic(span(t, orb.appear + 600, MERGE));
          const r = unit * 0.36 * (1 - fall);
          const a = orb.angle + fall * 5.5 + t * 0.0003;
          const x = cx + Math.cos(a) * r;
          const y = cy + Math.sin(a) * r * lerp(1, FLAT * 2, fall);
          orb.trail.push({ x, y });
          if (orb.trail.length > 26) orb.trail.shift();

          ctx.lineCap = "round";
          for (let i = 1; i < orb.trail.length; i++) {
            const k = i / orb.trail.length;
            ctx.globalAlpha = k * 0.7;
            ctx.strokeStyle = orb.color;
            ctx.lineWidth = 1 + k * 3;
            ctx.beginPath();
            ctx.moveTo(orb.trail[i - 1].x, orb.trail[i - 1].y);
            ctx.lineTo(orb.trail[i].x, orb.trail[i].y);
            ctx.stroke();
          }
          haze(ctx, orb.color, x, y, unit * 0.06 * born, 0.35);
          glow(ctx, orb.color, x, y, unit * 0.03 * born, 1);
        }
      }

      if (t >= MERGE && !merged) {
        merged = true;
        burst(sparks, cx, cy, 140, ["#ffffff", "#fde68a", "#fbbf24", ...TRIBUTE], [0.1, 0.6], [0.6, 1.8], [600, 1500]);
      }

      const form = ease.outBack(span(t, MERGE, MERGE + 900));
      const Rh = unit * HOLE_RADIUS * Math.max(0, form);
      const project = (lx: number, ly: number) => [cx + lx * cos - ly * sin, cy + lx * sin + ly * cos] as const;

      if (Rh > 0.5) {
        const breathe = 1 + Math.sin(t * 0.0015) * 0.05;
        haze(ctx, "#fbbf24", cx, cy, Rh * 9 * breathe, 0.16);
        haze(ctx, "#844dfe", cx, cy, Rh * 14 * breathe, 0.12);

        // Jatos relativísticos ao longo do eixo do disco.
        const jet = ease.outExpo(span(t, JETS, JETS + 700));
        if (jet > 0) {
          if (!launched) {
            launched = true;
            burst(sparks, cx, cy, 90, ["#ffffff", "#e9d5ff", "#fde68a"], [0.2, 0.8], [0.6, 1.6], [400, 1100]);
          }
          const flicker = 0.85 + Math.sin(t * 0.03) * 0.1 + Math.sin(t * 0.071) * 0.05;
          const length = diag * 0.55 * jet;
          const ax = -sin;
          const ay = cos;
          for (const dir of [1, -1] as const) {
            const ex = cx + ax * length * dir;
            const ey = cy + ay * length * dir;
            const g = ctx.createLinearGradient(cx, cy, ex, ey);
            g.addColorStop(0, `rgba(255, 255, 255, ${0.95 * flicker})`);
            g.addColorStop(0.2, `rgba(233, 213, 255, ${0.6 * flicker})`);
            g.addColorStop(0.6, `rgba(167, 139, 250, ${0.25 * flicker})`);
            g.addColorStop(1, "rgba(132, 77, 254, 0)");
            ctx.strokeStyle = g;
            for (const [width, alpha] of [
              [Rh * 1.4, 0.18],
              [Rh * 0.55, 0.5],
              [Math.max(1.5, Rh * 0.12), 1],
            ] as const) {
              ctx.globalAlpha = alpha;
              ctx.lineWidth = width;
              ctx.beginPath();
              ctx.moveTo(cx, cy);
              ctx.lineTo(ex, ey);
              ctx.stroke();
            }
          }
          if (Math.random() < dt * 0.25) {
            knots.push({ dir: Math.random() < 0.5 ? 1 : -1, d: Rh, speed: rand(0.5, 1.1), offset: rand(-1, 1), size: rand(0.8, 2) });
          }
          for (let i = knots.length - 1; i >= 0; i--) {
            const k = knots[i];
            k.d += k.speed * dt;
            if (k.d > length) {
              knots.splice(i, 1);
              continue;
            }
            const spread = (k.d / length) * Rh * 0.6 * k.offset;
            const x = cx + ax * k.d * k.dir + cos * spread;
            const y = cy + ay * k.d * k.dir + sin * spread;
            glow(ctx, "#f5f3ff", x, y, k.size * 4, 1 - k.d / length);
          }
        }

        // Disco de acreção: metade de trás, sombra com lente gravitacional, metade da frente.
        const drawDisk = (front: boolean) => {
          for (const p of disk) {
            if (!front) p.angle += (0.0016 / Math.pow(p.r, 1.5)) * dt;
            const sinA = Math.sin(p.angle);
            if (sinA >= 0 !== front) continue;
            const doppler = 0.5 + 0.5 * Math.cos(p.angle + 0.6);
            const [x, y] = project(Math.cos(p.angle) * p.r * Rh, sinA * p.r * Rh * FLAT);
            const color = scale(DISK, (p.r - 1.3) / 3.2);
            ctx.globalAlpha = (0.3 + 0.7 * doppler) * Math.min(1, form);
            ctx.fillStyle = color;
            ctx.fillRect(x - p.size / 2, y - p.size / 2, p.size, p.size);
          }
          ctx.globalAlpha = 1;
        };

        drawDisk(false);

        // Lente: o lado de trás do disco aparece curvado por cima da sombra.
        ctx.globalAlpha = 0.75 * Math.min(1, form);
        ctx.lineWidth = Rh * 0.32;
        const lens = ctx.createLinearGradient(cx - Rh * 2, cy, cx + Rh * 2, cy);
        lens.addColorStop(0, "rgba(251, 191, 36, 0.2)");
        lens.addColorStop(0.5, "rgba(254, 243, 199, 0.95)");
        lens.addColorStop(1, "rgba(251, 191, 36, 0.35)");
        ctx.strokeStyle = lens;
        ctx.beginPath();
        ctx.ellipse(cx, cy, Rh * 1.75, Rh * 1.45, TILT, Math.PI, TAU);
        ctx.stroke();
        ctx.globalAlpha = 0.35 * Math.min(1, form);
        ctx.lineWidth = Rh * 0.14;
        ctx.beginPath();
        ctx.ellipse(cx, cy, Rh * 1.45, Rh * 1.2, TILT, 0, Math.PI);
        ctx.stroke();

        // Sombra e anel de fótons.
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#000000";
        ctx.beginPath();
        ctx.arc(cx, cy, Rh, 0, TAU);
        ctx.fill();
        ctx.globalCompositeOperation = "lighter";
        const photon = ctx.createRadialGradient(cx, cy, Rh * 0.96, cx, cy, Rh * 1.22);
        photon.addColorStop(0, "rgba(255, 255, 255, 0)");
        photon.addColorStop(0.2, "rgba(255, 251, 235, 0.95)");
        photon.addColorStop(0.55, "rgba(251, 191, 36, 0.45)");
        photon.addColorStop(1, "rgba(251, 191, 36, 0)");
        ctx.fillStyle = photon;
        ctx.beginPath();
        ctx.arc(cx, cy, Rh * 1.22, 0, TAU);
        ctx.fill();

        drawDisk(true);
      }

      const ring = span(t, MERGE, MERGE + 1500);
      if (ring > 0 && ring < 1) shockRing(ctx, "#fde68a", cx, cy, ease.outCubic(ring) * diag * 0.6, 3, (1 - ring) * 0.85, 0.7, TILT);
      const ring2 = span(t, JETS, JETS + 1600);
      if (ring2 > 0 && ring2 < 1) shockRing(ctx, "#c4b5fd", cx, cy, ease.outCubic(ring2) * diag * 0.7, 2.5, (1 - ring2) * 0.7);
      updateSparks(ctx, sparks, dt, 0.002);

      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      flash(ctx, w, h, "#fffbeb", 0.9 * pulse(t, MERGE, 40, 800));
      flash(ctx, w, h, "#f5f3ff", 0.6 * pulse(t, JETS, 40, 700));

      if (t < MERGE) return 2.5 * ease.inCubic(span(t, MERGE - 1500, MERGE));
      if (t < JETS) return 8 * (1 - span(t, MERGE, MERGE + 700));
      return 11 * Math.pow(1 - span(t, JETS, JETS + 1300), 2);
    },
  };
}
