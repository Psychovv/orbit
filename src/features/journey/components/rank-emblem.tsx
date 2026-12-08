"use client";

import React, { useId } from "react";
import { cn } from "@/shared/lib/utils";
import { rankById, type RankId } from "../domain/ranks";

/** Emblema vetorial de cada classe (64×64), usado no menu, no topo da Jornada e no cartão de ascensão. */
export function RankEmblem({
  rank,
  size = 40,
  className,
  locked = false,
  glow = false,
}: {
  rank: RankId;
  size?: number;
  className?: string;
  locked?: boolean;
  glow?: boolean;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = (name: string) => `${uid}-${name}`;
  const color = rankById(rank).color;

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden="true"
      className={cn("shrink-0", locked && "opacity-40 grayscale", className)}
      style={glow && !locked ? { filter: `drop-shadow(0 0 ${Math.round(size / 6)}px ${color}88)` } : undefined}
    >
      <defs>
        <radialGradient id={id("halo")}>
          <stop offset="0%" stopColor={color} stopOpacity="0.45" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="31" fill={`url(#${id("halo")})`} />
      {EMBLEMS[rank](id)}
    </svg>
  );
}

type Draw = (id: (name: string) => string) => React.ReactNode;

const STAR_POINTS = (() => {
  const points: string[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 1 ? 4.5 : i % 4 === 0 ? 27 : 13;
    points.push(`${(32 + Math.cos(a) * r).toFixed(2)},${(32 + Math.sin(a) * r).toFixed(2)}`);
  }
  return points.join(" ");
})();

const NOVA_RAYS = Array.from({ length: 18 }, (_, i) => {
  const a = (i / 18) * Math.PI * 2;
  const r = i % 2 === 0 ? 28 : 20;
  return { x1: 32 + Math.cos(a) * 9, y1: 32 + Math.sin(a) * 9, x2: 32 + Math.cos(a) * r, y2: 32 + Math.sin(a) * r, color: i % 3 === 0 ? "#67e8f9" : i % 3 === 1 ? "#f0abfc" : "#fde68a" };
});

const EMBLEMS: Record<RankId, Draw> = {
  poeira: () => (
    <g>
      {[
        [32, 32, 3.4, "#ffffff"],
        [24, 27, 1.9, "#e9d5ff"],
        [41, 25, 2.3, "#c4b5fd"],
        [39, 40, 1.7, "#e9d5ff"],
        [25, 40, 2.5, "#c4b5fd"],
        [33, 19, 1.5, "#ffffff"],
        [46, 33, 1.3, "#a78bfa"],
        [18, 33, 1.2, "#a78bfa"],
        [33, 46, 1.4, "#e9d5ff"],
        [28, 32, 1, "#ffffff"],
        [37, 31, 1.2, "#ffffff"],
        [29, 23, 0.9, "#c4b5fd"],
        [43, 45, 0.9, "#c4b5fd"],
      ].map(([cx, cy, r, fill], i) => (
        <circle key={i} cx={cx} cy={cy} r={r} fill={fill as string} />
      ))}
    </g>
  ),
  asteroide: (id) => (
    <g>
      <defs>
        <radialGradient id={id("rock")} cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor="#ead7b8" />
          <stop offset="45%" stopColor="#a88b6a" />
          <stop offset="100%" stopColor="#2f261e" />
        </radialGradient>
      </defs>
      <path
        d="M20 24 C24 14 40 11 46 19 C54 26 53 40 45 46 C37 53 22 51 17 42 C12 34 15 28 20 24 Z"
        fill={`url(#${id("rock")})`}
      />
      <circle cx="38" cy="27" r="4" fill="#2b231c" opacity="0.5" />
      <circle cx="26" cy="38" r="3" fill="#2b231c" opacity="0.45" />
      <circle cx="41" cy="41" r="2.2" fill="#2b231c" opacity="0.45" />
      <path d="M20 24 C24 14 40 11 46 19" fill="none" stroke="#fbbf24" strokeOpacity="0.45" strokeWidth="1" />
    </g>
  ),
  lua: (id) => (
    <g>
      <defs>
        <radialGradient id={id("moon")} cx="62%" cy="38%" r="70%">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="60%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#64748b" />
        </radialGradient>
        <clipPath id={id("disc")}>
          <circle cx="32" cy="32" r="18" />
        </clipPath>
      </defs>
      <circle cx="32" cy="32" r="18" fill={`url(#${id("moon")})`} />
      <g clipPath={`url(#${id("disc")})`}>
        <circle cx="38" cy="26" r="3" fill="#475569" opacity="0.35" />
        <circle cx="41" cy="37" r="2" fill="#475569" opacity="0.35" />
        <circle cx="33" cy="40" r="2.4" fill="#475569" opacity="0.3" />
        <circle cx="21" cy="32" r="18" fill="#06050d" opacity="0.78" />
      </g>
      <ellipse cx="32" cy="32" rx="28" ry="7" fill="none" stroke="#cbd5e1" strokeOpacity="0.35" strokeWidth="0.8" transform="rotate(-14 32 32)" />
    </g>
  ),
  planeta: (id) => (
    <g>
      <defs>
        <linearGradient id={id("bands")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#67e8f9" />
          <stop offset="22%" stopColor="#0891b2" />
          <stop offset="38%" stopColor="#a5b4fc" />
          <stop offset="52%" stopColor="#6366f1" />
          <stop offset="68%" stopColor="#22d3ee" />
          <stop offset="84%" stopColor="#155e75" />
          <stop offset="100%" stopColor="#0e7490" />
        </linearGradient>
        <radialGradient id={id("shade")} cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.2" />
          <stop offset="50%" stopColor="#000000" stopOpacity="0" />
          <stop offset="100%" stopColor="#020617" stopOpacity="0.75" />
        </radialGradient>
      </defs>
      <g transform="rotate(-18 32 32)">
        <ellipse cx="32" cy="32" rx="28" ry="7.5" fill="none" stroke="#c7d2fe" strokeOpacity="0.55" strokeWidth="2.6" />
        <circle cx="32" cy="32" r="15" fill={`url(#${id("bands")})`} />
        <circle cx="32" cy="32" r="15" fill={`url(#${id("shade")})`} />
        <path d="M4 32 A28 7.5 0 0 0 60 32" fill="none" stroke="#e0e7ff" strokeWidth="2.6" />
      </g>
    </g>
  ),
  estrela: (id) => (
    <g>
      <defs>
        <radialGradient id={id("star")}>
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor="#fde68a" />
          <stop offset="100%" stopColor="#f59e0b" />
        </radialGradient>
      </defs>
      <polygon points={STAR_POINTS} fill={`url(#${id("star")})`} />
      <circle cx="32" cy="32" r="6.5" fill="#fffbeb" />
    </g>
  ),
  gigante: (id) => (
    <g>
      <defs>
        <radialGradient id={id("giant")} cx="45%" cy="42%" r="60%">
          <stop offset="0%" stopColor="#fecaca" />
          <stop offset="55%" stopColor="#ef4444" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="27" fill="none" stroke="#f87171" strokeOpacity="0.25" strokeWidth="1" />
      <circle cx="32" cy="32" r="21" fill={`url(#${id("giant")})`} />
      <circle cx="26" cy="27" r="5" fill="#fb923c" opacity="0.35" />
      <circle cx="38" cy="36" r="6" fill="#fb923c" opacity="0.25" />
      <circle cx="30" cy="40" r="3.5" fill="#fdba74" opacity="0.3" />
    </g>
  ),
  supernova: () => (
    <g>
      {NOVA_RAYS.map((ray, i) => (
        <line key={i} x1={ray.x1} y1={ray.y1} x2={ray.x2} y2={ray.y2} stroke={ray.color} strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
      ))}
      <circle cx="32" cy="32" r="22" fill="none" stroke="#f0abfc" strokeOpacity="0.5" strokeWidth="1" />
      <circle cx="32" cy="32" r="7" fill="#f0abfc" opacity="0.4" />
      <circle cx="32" cy="32" r="4.5" fill="#ffffff" />
    </g>
  ),
  quasar: (id) => (
    <g>
      <defs>
        <linearGradient id={id("jet")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#a78bfa" stopOpacity="0" />
          <stop offset="50%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#a78bfa" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id("disk")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#f97316" />
          <stop offset="50%" stopColor="#fef3c7" />
          <stop offset="100%" stopColor="#fbbf24" />
        </linearGradient>
      </defs>
      <g transform="rotate(-16 32 32)">
        <rect x="31" y="1" width="2" height="62" fill={`url(#${id("jet")})`} />
        <ellipse cx="32" cy="32" rx="25" ry="6.5" fill="none" stroke={`url(#${id("disk")})`} strokeWidth="3.5" opacity="0.7" />
        <circle cx="32" cy="32" r="8.5" fill="none" stroke="#fef3c7" strokeWidth="1.6" />
        <circle cx="32" cy="32" r="7.4" fill="#000000" />
        <path d="M7 32 A25 6.5 0 0 0 57 32" fill="none" stroke={`url(#${id("disk")})`} strokeWidth="3.5" />
      </g>
    </g>
  ),
};
