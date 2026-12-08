"use client";

import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import { rankForLevel } from "../domain/ranks";
import { RankEmblem } from "./rank-emblem";

const DURATION_MS = 3200;

/** Pseudoaleatório fixo por índice: as faíscas variam entre si, mas o render continua puro. */
const noise = (i: number) => {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

const SPARKS = Array.from({ length: 22 }, (_, i) => {
  const angle = (i / 22) * Math.PI * 2 + noise(i) * 0.3;
  const distance = 110 + noise(i + 50) * 90;
  return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, size: 3 + noise(i + 100) * 4, delay: noise(i + 150) * 0.15 };
});

/** Subida de nível dentro da mesma classe: anel de luz, faíscas e o número novo. Some sozinha. */
export function LevelUpBurst({ level, onDone }: { level: number; onDone: () => void }) {
  const rank = rankForLevel(level);
  useEffect(() => {
    const timer = window.setTimeout(onDone, DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [onDone]);

  return createPortal(
    <div
      // Não bloqueia: quem está concluindo tarefas em sequência não perde o clique seguinte.
      className="pointer-events-none fixed inset-0 z-[105] flex items-center justify-center"
      role="status"
      aria-live="polite"
      aria-label={`Nível ${level}`}
    >
      <motion.div
        className="absolute inset-0 bg-[#03010a]/80 backdrop-blur-[3px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 1, 0] }}
        transition={{ duration: DURATION_MS / 1000, times: [0, 0.12, 0.78, 1] }}
      />
      <div className="relative flex items-center justify-center">
        {[0, 0.18, 0.36].map((delay) => (
          <motion.span
            key={delay}
            className="absolute rounded-full border-2"
            style={{ borderColor: rank.color, width: 120, height: 120 }}
            initial={{ scale: 0.3, opacity: 0.9 }}
            animate={{ scale: 3.4, opacity: 0 }}
            transition={{ duration: 1.5, delay, ease: [0.16, 1, 0.3, 1] }}
          />
        ))}
        <motion.span
          className="absolute rounded-full"
          style={{ width: 260, height: 260, background: `radial-gradient(circle, ${rank.color}55 0%, transparent 65%)` }}
          initial={{ scale: 0.2, opacity: 0 }}
          animate={{ scale: [0.2, 1.2, 1], opacity: [0, 1, 0] }}
          transition={{ duration: 2.4, times: [0, 0.25, 1] }}
        />
        {SPARKS.map((s, i) => (
          <motion.span
            key={i}
            className="absolute rounded-full"
            style={{ width: s.size, height: s.size, background: i % 3 === 0 ? "#ffffff" : rank.color, boxShadow: `0 0 10px ${rank.color}` }}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{ x: s.x, y: s.y, opacity: 0, scale: 0.3 }}
            transition={{ duration: 1.3, delay: 0.1 + s.delay, ease: "easeOut" }}
          />
        ))}

        <motion.div
          className="relative flex flex-col items-center text-center"
          initial={{ scale: 0.6, opacity: 0, filter: "blur(10px)" }}
          animate={{ scale: [0.6, 1.08, 1], opacity: [0, 1, 1, 0], filter: ["blur(10px)", "blur(0px)", "blur(0px)", "blur(4px)"] }}
          transition={{ duration: DURATION_MS / 1000, times: [0, 0.15, 0.8, 1] }}
        >
          <RankEmblem rank={rank.id} size={44} glow />
          <span className="mt-2 text-[11px] font-bold uppercase tracking-[0.4em]" style={{ color: rank.color }}>
            Subiu de nível
          </span>
          <span className="font-black leading-none tracking-tight text-white" style={{ fontSize: 96, textShadow: `0 0 40px ${rank.color}` }}>
            {level}
          </span>
          <span className="mt-1 text-sm font-semibold text-zinc-300">{rank.name}</span>
        </motion.div>
      </div>
    </div>,
    document.body
  );
}
