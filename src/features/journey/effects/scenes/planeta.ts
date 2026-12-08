import {
  TAU,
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
  span,
  stage,
  type Scene,
} from "../canvas-kit";

/**
 * Planeta — "Anéis": um disco de poeira gira e se condensa num gigante gasoso de faixas. O que
 * sobra assenta em anéis, uma lua entra em órbita e um brilho percorre a atmosfera.
 */
const BANDS = ["#0e7490", "#155e75", "#0891b2", "#22d3ee", "#67e8f9", "#3730a3", "#6366f1", "#a5b4fc", "#0ea5e9", "#164e63"] as const;
const RING_COLORS = ["#e0e7ff", "#c7d2fe", "#a5f3fc", "#ffffff", "#bae6fd"] as const;

const FORM_START = 1300;
const FORM_END = 3000;
const GLINT_AT = 3600;
const PLANET_RADIUS = 0.11;
const TILT = -0.32;
const FLAT = 0.27;

interface RingParticle {
  startR: number;
  ringR: number;
  angle: number;
  speed: number;
  size: number;
  color: string;
  consumed: boolean;
  alpha: number;
}

export function createPlanetaScene(): Scene {
  const stars = makeStars(200);
  const texture = makeBandTexture(1024, 512);
  const particles: RingParticle[] = Array.from({ length: 1000 }, () => {
    // Anéis entre 1,4R e 2,3R, com a divisão de Cassini em ~1,8R.
    let ringR = rand(1.4, 2.3);
    if (ringR > 1.76 && ringR < 1.86) ringR += 0.1;
    return {
      startR: rand(0.6, 4),
      ringR,
      angle: Math.random() * TAU,
      speed: 0.0011 / Math.pow(ringR, 1.5),
      size: rand(0.5, 1.5),
      color: pick(RING_COLORS),
      consumed: Math.random() < 0.35,
      alpha: rand(0.35, 1),
    };
  });

  const cos = Math.cos(TILT);
  const sin = Math.sin(TILT);
  const project = (cx: number, cy: number, lx: number, ly: number) =>
    [cx + lx * cos - ly * sin, cy + lx * sin + ly * cos] as const;

  return {
    revealAt: 3900,
    draw({ ctx, w, h, t, dt }) {
      const { cx, cy, unit } = stage(w, h);
      drawStars(ctx, stars, w, h, t, 0.65 * span(t, 0, 1200));

      const form = span(t, FORM_START, FORM_END);
      const grow = ease.outBack(form);
      const R = unit * PLANET_RADIUS * Math.max(grow, 0);
      const settle = ease.inOutCubic(form);
      const unitR = unit * PLANET_RADIUS;
      const fadeIn = span(t, 0, 900);

      ctx.globalCompositeOperation = "lighter";
      haze(ctx, "#0891b2", cx, cy, unitR * 3.5, 0.12 + 0.1 * form);

      const drawRing = (front: boolean) => {
        for (const p of particles) {
          if (front === false) p.angle += p.speed * dt * (1 + (1 - settle) * 1.5);
          const sinA = Math.sin(p.angle);
          if (sinA >= 0 !== front) continue;
          let r: number;
          let alpha = p.alpha * fadeIn;
          if (p.consumed) {
            r = lerp(p.startR, 0, ease.inCubic(form));
            alpha *= 1 - form;
            if (alpha <= 0.01) continue;
          } else {
            r = lerp(p.startR, p.ringR, settle);
          }
          const flat = lerp(0.6, FLAT, settle);
          const [x, y] = project(cx, cy, Math.cos(p.angle) * r * unitR, sinA * r * unitR * flat);
          ctx.globalAlpha = alpha * (0.55 + 0.45 * (front ? 1 : 0.6));
          ctx.fillStyle = p.color;
          ctx.fillRect(x - p.size / 2, y - p.size / 2, p.size, p.size);
        }
        ctx.globalAlpha = 1;
      };

      drawRing(false);
      ctx.globalCompositeOperation = "source-over";

      // O planeta.
      if (R > 0.5) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, TAU);
        ctx.clip();
        ctx.translate(cx, cy);
        ctx.rotate(TILT * 0.6);
        const texW = R * 4;
        const offset = ((t * 0.012) % texW) - texW;
        ctx.drawImage(texture, -R + offset, -R, texW, R * 2);
        ctx.drawImage(texture, -R + offset + texW, -R, texW, R * 2);
        ctx.restore();

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, TAU);
        ctx.clip();
        const shade = ctx.createRadialGradient(cx - R * 0.45, cy - R * 0.5, R * 0.1, cx, cy, R * 1.15);
        shade.addColorStop(0, "rgba(255, 255, 255, 0.18)");
        shade.addColorStop(0.45, "rgba(0, 0, 0, 0)");
        shade.addColorStop(1, "rgba(2, 6, 23, 0.85)");
        ctx.fillStyle = shade;
        ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
        ctx.restore();

        // Atmosfera.
        ctx.globalCompositeOperation = "lighter";
        const atmo = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.18);
        atmo.addColorStop(0, "rgba(34, 211, 238, 0)");
        atmo.addColorStop(0.5, "rgba(103, 232, 249, 0.35)");
        atmo.addColorStop(1, "rgba(34, 211, 238, 0)");
        ctx.fillStyle = atmo;
        ctx.beginPath();
        ctx.arc(cx, cy, R * 1.18, 0, TAU);
        ctx.fill();
      }

      ctx.globalCompositeOperation = "lighter";
      drawRing(true);

      // Lua pequena em órbita.
      const moon = span(t, FORM_END, FORM_END + 900);
      if (moon > 0) {
        const a = t * 0.0007 + 1;
        const [x, y] = project(cx, cy, Math.cos(a) * unitR * 2.9, Math.sin(a) * unitR * 2.9 * FLAT);
        const behind = Math.sin(a) < 0 && Math.hypot(x - cx, y - cy) < R;
        if (!behind) {
          ctx.globalCompositeOperation = "source-over";
          ctx.globalAlpha = moon;
          const g = ctx.createRadialGradient(x - 2, y - 2, 0.5, x, y, unitR * 0.14);
          g.addColorStop(0, "#f1f5f9");
          g.addColorStop(1, "#475569");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, unitR * 0.12, 0, TAU);
          ctx.fill();
          ctx.globalCompositeOperation = "lighter";
          glow(ctx, "#bae6fd", x, y, unitR * 0.35, moon * 0.35);
        }
      }

      // Brilho correndo pela borda da atmosfera.
      const glint = span(t, GLINT_AT, GLINT_AT + 1100);
      if (glint > 0 && glint < 1 && R > 0) {
        const a = lerp(Math.PI * 1.05, Math.PI * 1.75, ease.inOutSine(glint));
        const gx = cx + Math.cos(a) * R * 1.02;
        const gy = cy + Math.sin(a) * R * 1.02;
        const strength = Math.sin(glint * Math.PI);
        glow(ctx, "#ffffff", gx, gy, unitR * 0.5, strength);
        ctx.globalAlpha = strength * 0.5;
        const streak = ctx.createLinearGradient(gx - unitR * 1.5, gy, gx + unitR * 1.5, gy);
        streak.addColorStop(0, "rgba(255,255,255,0)");
        streak.addColorStop(0.5, "rgba(224,242,254,0.9)");
        streak.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = streak;
        ctx.fillRect(gx - unitR * 1.5, gy - 1, unitR * 3, 2);
      }
      haze(ctx, "#a5f3fc", cx, cy, unitR * 2.2, 0.35 * pulse(t, FORM_END - 200, 200, 900));

      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      flash(ctx, w, h, "#ecfeff", 0.18 * pulse(t, FORM_END - 150, 120, 500));
      return 0;
    },
  };
}

function makeBandTexture(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.fillStyle = BANDS[0];
  ctx.fillRect(0, 0, width, height);

  let y = 0;
  while (y < height) {
    const bandH = rand(0.03, 0.11) * height;
    const color = pick(BANDS);
    const amp = rand(2, 7);
    // Frequência inteira: a borda fecha o ciclo e a textura emenda sem costura.
    const freq = Math.floor(rand(2, 6));
    const phase = Math.random() * TAU;
    ctx.fillStyle = color;
    ctx.globalAlpha = rand(0.55, 0.95);
    ctx.beginPath();
    ctx.moveTo(0, y);
    // Bordas onduladas e periódicas (a textura se repete na horizontal).
    for (let x = 0; x <= width; x += 8) ctx.lineTo(x, y + Math.sin((x / width) * TAU * freq + phase) * amp);
    for (let x = width; x >= 0; x -= 8) ctx.lineTo(x, y + bandH + Math.sin((x / width) * TAU * freq + phase + 1) * amp);
    ctx.closePath();
    ctx.fill();
    y += bandH * rand(0.7, 1);
  }

  // Uma grande tempestade oval.
  ctx.globalAlpha = 0.5;
  const sx = width * 0.3;
  const sy = height * 0.62;
  const storm = ctx.createRadialGradient(sx, sy, 0, sx, sy, height * 0.07);
  storm.addColorStop(0, "#e0f2fe");
  storm.addColorStop(1, "rgba(224, 242, 254, 0)");
  ctx.fillStyle = storm;
  ctx.beginPath();
  ctx.ellipse(sx, sy, height * 0.12, height * 0.05, 0, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
  return canvas;
}
