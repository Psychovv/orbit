import React, { useId } from "react";
import type { ClawdAction } from "../domain/behavior";
import styles from "./clawd.module.css";

/** Área do sprite em pixels de pixel art. Objetos (mesa, telescópio) passam dela para o lado. */
export const SPRITE_W = 20;
export const SPRITE_H = 16;

const ORANGE = "#D97757";
const EYE = "#1b1411";

function Px({ x, y, w = 1, h = 1, fill, className, style }: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  fill: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  return <rect x={x} y={y} width={w} height={h} fill={fill} className={className} style={style} />;
}

const CODE_LINES: Array<[indent: number, width: number, color: string]> = [
  [0, 4, "#b494ff"],
  [1, 5, "#6ee7b7"],
  [2, 3, ORANGE],
  [1, 6, "#e9e7f2"],
  [0, 3, "#b494ff"],
  [2, 4, "#6ee7b7"],
];

function Desk({ clipId }: { clipId: string }) {
  return (
    <g>
      {/* mesa */}
      <Px x={17} y={11} w={13} fill="#7a5236" />
      <Px x={18} y={12} h={4} fill="#5c3d28" />
      <Px x={28} y={12} h={4} fill="#5c3d28" />
      {/* monitor */}
      <Px x={24} y={9} w={2} h={2} fill="#3b3552" />
      <Px x={19} y={1} w={11} h={8} fill="#3b3552" />
      <Px x={20} y={2} w={9} h={6} fill="#120f24" />
      <clipPath id={clipId}>
        <rect x={20} y={2} width={9} height={6} />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        <g className={styles.code}>
          {[0, 12].flatMap((offset) =>
            CODE_LINES.map(([indent, width, color], i) => (
              <Px key={`${offset}-${i}`} x={21 + indent} y={3 + offset + i * 2} w={width} fill={color} />
            ))
          )}
        </g>
      </g>
      <Px x={28} y={8} fill="#34d399" className={styles.led} />
      {/* teclado */}
      <Px x={18} y={10} w={5} fill="#d4d0e0" />
    </g>
  );
}

function Telescope() {
  return (
    <g>
      {/* tripé */}
      <Px x={22} y={9} h={7} fill="#4b4466" />
      <Px x={21} y={9} h={3} fill="#4b4466" />
      <Px x={20} y={12} h={2} fill="#4b4466" />
      <Px x={19} y={14} h={2} fill="#4b4466" />
      <Px x={23} y={9} h={3} fill="#4b4466" />
      <Px x={24} y={12} h={2} fill="#4b4466" />
      <Px x={25} y={14} h={2} fill="#4b4466" />
      <Px x={21} y={8} w={3} fill="#4b4466" />
      {/* tubo */}
      <Px x={17} y={7} w={2} h={2} fill="#2a2540" />
      <Px x={19} y={6} w={3} h={2} fill="#d9d4ee" />
      <Px x={22} y={5} w={3} h={2} fill="#d9d4ee" />
      <Px x={25} y={4} w={3} h={2} fill="#d9d4ee" />
      <Px x={28} y={3} w={2} h={3} fill="#8b7fc7" />
      {/* estrela avistada */}
      <g className={styles.sparkle}>
        <Px x={33} y={-5} h={3} fill="#fde68a" />
        <Px x={32} y={-4} w={3} fill="#fde68a" />
      </g>
      <Px x={36} y={-7} fill="#fde68a" className={styles.sparkle} />
    </g>
  );
}

function Magnifier() {
  return (
    <g className={styles.tool}>
      <Px x={18} y={8} fill="#7a5236" />
      <Px x={19} y={5} w={2} h={2} fill="#bfe3ff" />
      <Px x={19} y={5} fill="#ffffff" />
      <Px x={19} y={4} w={2} fill="#4b4466" />
      <Px x={19} y={7} w={2} fill="#4b4466" />
      <Px x={18} y={5} h={2} fill="#4b4466" />
      <Px x={21} y={5} h={2} fill="#4b4466" />
    </g>
  );
}

function Mug() {
  return (
    <g className={styles.tool}>
      <g className={styles.steam}>
        <Px x={19} y={6} fill="#d4d0e0" />
        <Px x={20} y={5} fill="#d4d0e0" />
        <Px x={19} y={4} fill="#d4d0e0" />
      </g>
      <Px x={18} y={8} w={3} h={3} fill="#f4f1ea" />
      <Px x={18} y={8} w={3} fill="#6b4226" />
      <Px x={21} y={9} fill="#f4f1ea" />
    </g>
  );
}

function Book() {
  return (
    <g>
      <Px x={4} y={13} w={12} fill="#9f3a4a" />
      <Px x={5} y={10} w={5} h={3} fill="#f5ecd7" />
      <Px x={10} y={10} w={5} h={3} fill="#fbf5e6" />
      <Px x={6} y={11} w={3} fill="#cdbf9f" />
      <Px x={11} y={11} w={3} fill="#cdbf9f" />
      <Px x={10} y={10} w={5} h={3} fill="#fffaf0" className={styles.page} />
    </g>
  );
}

const CONFETTI: Array<[dx: number, dy: number, color: string, delay: number]> = [
  [-9, -8, "#844DFE", 0],
  [8, -9, "#fde68a", 0.15],
  [-6, -12, "#6ee7b7", 0.3],
  [5, -13, "#f472b6", 0.45],
  [-11, -3, "#38bdf8", 0.6],
  [11, -4, "#844DFE", 0.75],
  [0, -14, "#fde68a", 0.9],
  [-3, -10, "#f472b6", 1.05],
];

function Confetti() {
  return (
    <g className={styles.confetti}>
      {CONFETTI.map(([dx, dy, color, delay], i) => (
        <Px
          key={i}
          x={9 + (i % 3)}
          y={4}
          fill={color}
          style={{ "--dx": `${dx}px`, "--dy": `${dy}px`, animationDelay: `${delay}s` } as React.CSSProperties}
        />
      ))}
    </g>
  );
}

function Heart() {
  return (
    <g className={styles.heart}>
      <Px x={9} y={-4} fill="#f472b6" />
      <Px x={11} y={-4} fill="#f472b6" />
      <Px x={8} y={-3} w={5} fill="#f472b6" />
      <Px x={9} y={-2} w={3} fill="#f472b6" />
      <Px x={10} y={-1} fill="#f472b6" />
    </g>
  );
}

const BALLS: Array<[color: string, delay: number]> = [
  ["#844DFE", 0],
  ["#fde68a", -0.5],
  ["#6ee7b7", -1],
];

function Juggle() {
  return (
    <g>
      {BALLS.map(([color, delay]) => (
        <Px key={color} x={2} y={7} w={2} h={2} fill={color} className={styles.ball} style={{ animationDelay: `${delay}s` }} />
      ))}
    </g>
  );
}

function Balloon() {
  return (
    <g>
      <g className={styles.balloon}>
        <Px x={18} y={-7} w={3} fill="#ef4444" />
        <Px x={17} y={-6} w={5} h={4} fill="#ef4444" />
        <Px x={18} y={-2} w={3} fill="#ef4444" />
        <Px x={19} y={-1} fill="#b91c1c" />
        <Px x={18} y={-6} fill="#fca5a5" />
      </g>
      <Px x={19} y={0} h={2} fill="#d4d0e0" />
      <Px x={18} y={2} h={3} fill="#d4d0e0" />
      <Px x={17} y={5} h={2} fill="#d4d0e0" />
    </g>
  );
}

const AURA: Array<[x: number, y: number, color: string, delay: number]> = [
  [1, 3, "#b494ff", 0],
  [18, 2, "#fde68a", -0.5],
  [0, 10, "#fde68a", -1],
  [19, 11, "#b494ff", -0.25],
];

function Aura({ className }: { className: string }) {
  return (
    <g>
      {AURA.map(([x, y, color, delay]) => (
        <Px key={`${x}-${y}`} x={x} y={y} fill={color} className={className} style={{ animationDelay: `${delay}s` }} />
      ))}
    </g>
  );
}

function Clipboard() {
  return (
    <g>
      <Px x={17} y={6} w={5} h={7} fill="#8b5a3c" />
      <Px x={18} y={5} w={3} fill="#9ca3af" />
      <Px x={18} y={7} w={3} h={5} fill="#f8fafc" />
      <Px x={19} y={8} w={2} fill="#cbd5e1" />
      <Px x={19} y={10} w={2} fill="#cbd5e1" />
      <Px x={18} y={8} fill="#22c55e" className={styles.check} />
      <Px x={18} y={10} fill="#22c55e" className={styles.check} style={{ animationDelay: "0.8s" }} />
      <g className={styles.pencil}>
        <Px x={22} y={5} h={3} fill="#facc15" />
        <Px x={22} y={8} fill="#1b1411" />
      </g>
    </g>
  );
}

function Coin() {
  return (
    <g className={styles.coin}>
      <g className={styles.coinSpin}>
        <Px x={17} y={7} w={2} h={2} fill="#facc15" />
        <Px x={17} y={7} fill="#fef08a" />
      </g>
    </g>
  );
}

function Plant() {
  return (
    <g>
      <g className={styles.plant}>
        <Px x={22} y={8} h={4} fill="#22c55e" />
        <Px x={20} y={9} w={2} fill="#4ade80" />
        <Px x={23} y={8} w={2} fill="#4ade80" />
        <Px x={21} y={7} fill="#4ade80" />
        <Px x={22} y={6} fill="#f472b6" className={styles.flower} />
      </g>
      <Px x={20} y={12} w={6} fill="#ea580c" />
      <Px x={21} y={13} w={4} h={3} fill="#c2410c" />
    </g>
  );
}

function WateringCan() {
  return (
    <g className={styles.tool}>
      <Px x={16} y={6} h={2} fill="#64748b" />
      <Px x={17} y={6} w={3} h={3} fill="#94a3b8" />
      <Px x={20} y={6} fill="#94a3b8" />
      <Px x={21} y={5} fill="#94a3b8" />
      <g className={styles.drops}>
        <Px x={22} y={6} fill="#38bdf8" />
        <Px x={22} y={8} fill="#38bdf8" />
        <Px x={23} y={7} fill="#38bdf8" />
      </g>
    </g>
  );
}

/** O Clawd em pixel art. Cada parte é um grupo para as animações mexerem nela sozinha. */
export function ClawdSprite({ action, scale = 3 }: { action: ClawdAction; scale?: number }) {
  const clipId = useId();

  return (
    <svg
      viewBox={`0 0 ${SPRITE_W} ${SPRITE_H}`}
      width={SPRITE_W * scale}
      height={SPRITE_H * scale}
      shapeRendering="crispEdges"
      className={styles.sprite}
      data-action={action}
      aria-hidden="true"
    >
      <g className={styles.whole}>
        {action === "computer" ? <Desk clipId={clipId} /> : null}
        {action === "telescope" ? <Telescope /> : null}
        {action === "water" ? <Plant /> : null}

        <g className={styles.legsA} fill={ORANGE}>
          <rect x={5} y={13} width={1} height={3} />
          <rect x={12} y={13} width={1} height={3} />
        </g>
        <g className={styles.legsB} fill={ORANGE}>
          <rect x={7} y={13} width={1} height={3} />
          <rect x={14} y={13} width={1} height={3} />
        </g>

        <g className={styles.torso}>
          <Px x={4} y={6} w={12} h={7} fill={ORANGE} />
          {action === "eat" ? <Px x={4} y={6} w={12} h={7} fill="#fde68a" className={styles.glow} /> : null}
          {action === "workout" ? <Px x={4} y={6} w={12} fill="#ef4444" /> : null}
          <g className={styles.eyesTrack}>
            <g className={styles.eyesLook}>
              <g className={styles.eyesBlink} fill={EYE}>
                <rect x={6} y={8} width={1} height={2} />
                <rect x={13} y={8} width={1} height={2} />
              </g>
            </g>
          </g>
          {action === "eat" || action === "yawn" ? (
            <g className={styles.mouth}>
              <Px x={8} y={11} w={4} fill={EYE} />
            </g>
          ) : null}
          {action === "read" ? <Book /> : null}
          <g className={styles.armL}>
            <Px x={2} y={9} w={2} h={2} fill={ORANGE} />
          </g>
          {action === "inspect" ? <Magnifier /> : null}
          {action === "coffee" ? <Mug /> : null}
          {action === "water" ? <WateringCan /> : null}
          {action === "coin" ? <Coin /> : null}
          <g className={styles.armR}>
            <Px x={16} y={9} w={action === "computer" ? 3 : 2} h={2} fill={ORANGE} />
          </g>
          {action === "checklist" ? <Clipboard /> : null}
        </g>
      </g>

      {action === "juggle" ? <Juggle /> : null}
      {action === "balloon" ? <Balloon /> : null}
      {action === "meditate" ? <Aura className={styles.aura} /> : null}
      {action === "eat" ? <Aura className={styles.glowSparkle} /> : null}
      {action === "workout" ? <Px x={17} y={4} fill="#7dd3fc" className={styles.sweat} /> : null}
      {action === "celebrate" ? <Confetti /> : null}
      {action === "pet" ? <Heart /> : null}
    </svg>
  );
}
