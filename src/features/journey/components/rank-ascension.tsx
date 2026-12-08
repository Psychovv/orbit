"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import { rankById, type RankId } from "../domain/ranks";
import { mix } from "../effects/canvas-kit";
import { RANK_SCENES } from "../effects/scenes";

export type AscensionVariant = "rank" | "awakening" | "replay";

const EYEBROW: Record<AscensionVariant, string> = {
  rank: "Nova classe desbloqueada",
  awakening: "Despertar",
  replay: "Ascensão",
};

const BACKDROP = 0.93;
const FADE_OUT_MS = 450;

/**
 * Cena em tela cheia da classe + cartão com o nome. Clicar antes do fim mostra o cartão na hora;
 * "Continuar", Esc ou clique fora fecham. Com movimento reduzido, só o cartão aparece.
 */
export function RankAscension({
  rank: rankId,
  level,
  variant,
  onDone,
}: {
  rank: RankId;
  level: number;
  variant: AscensionVariant;
  onDone: () => void;
}) {
  const rank = rankById(rankId);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const continueRef = useRef<HTMLButtonElement | null>(null);
  const [reducedMotion] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const [revealed, setRevealed] = useState(reducedMotion);
  const [closing, setClosing] = useState(false);

  const close = useCallback(() => setClosing(true), []);

  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(onDone, FADE_OUT_MS);
    return () => window.clearTimeout(timer);
  }, [closing, onDone]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [close]);

  useEffect(() => {
    if (revealed) continueRef.current?.focus({ preventScroll: true });
  }, [revealed]);

  useEffect(() => {
    if (reducedMotion) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    let w = 0;
    let h = 0;
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };
    resize();
    window.addEventListener("resize", resize);

    const scene = RANK_SCENES[rankId]();
    let start: number | null = null;
    let last: number | null = null;
    let frame = 0;
    let shake = 0;
    let shown = false;

    const render = (now: number) => {
      start ??= now;
      const dt = last === null ? 16 : Math.min(now - last, 50);
      last = now;
      const t = now - start;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = `rgba(3, 1, 10, ${BACKDROP * Math.min(1, t / 550)})`;
      ctx.fillRect(0, 0, w, h);

      const sx = shake > 0.2 ? (Math.random() * 2 - 1) * shake : 0;
      const sy = shake > 0.2 ? (Math.random() * 2 - 1) * shake : 0;
      ctx.save();
      ctx.translate(sx, sy);
      shake = scene.draw({ ctx, w, h, t, dt });
      ctx.restore();

      if (!shown && t >= scene.revealAt) {
        shown = true;
        setRevealed(true);
      }
      frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, [rankId, reducedMotion]);

  const letters = Array.from(rank.name);
  const words = rank.name.split(" ");
  // Índice da primeira letra de cada palavra no nome inteiro (o espaço conta uma posição).
  const wordOffsets = words.map((_, w) => words.slice(0, w).reduce((sum, word) => sum + Array.from(word).length + 1, 0));
  const title = variant === "awakening" ? "O Sistema despertou" : rank.name;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${EYEBROW[variant]}: ${rank.name}, nível ${level}`}
      className="fixed inset-0 z-[110] cursor-pointer select-none transition-opacity ease-out"
      style={{ opacity: closing ? 0 : 1, transitionDuration: `${FADE_OUT_MS}ms` }}
      onClick={() => (revealed ? close() : setRevealed(true))}
    >
      {reducedMotion ? (
        <div className="absolute inset-0 bg-[#03010a]/95" />
      ) : (
        <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />
      )}

      {revealed && (
        <div className="absolute inset-x-0 bottom-[4%] flex justify-center px-4 sm:bottom-[6%]">
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md cursor-default overflow-hidden rounded-3xl border bg-[#0b0918]/75 px-6 pb-5 pt-4 text-center backdrop-blur-xl"
            style={{ borderColor: `${rank.color}55`, boxShadow: `0 0 80px -12px ${rank.color}88, inset 0 1px 0 ${rank.color}33` }}
          >
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-px"
              style={{ background: `linear-gradient(90deg, transparent, ${rank.color}, transparent)` }}
            />
            <motion.p
              initial={{ opacity: 0, letterSpacing: "0.6em" }}
              animate={{ opacity: 1, letterSpacing: "0.32em" }}
              transition={{ duration: 0.9, ease: "easeOut" }}
              className="text-[10px] font-bold uppercase"
              style={{ color: rank.color }}
            >
              {EYEBROW[variant]}
            </motion.p>

            {variant === "awakening" ? (
              <motion.h2
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15, duration: 0.6 }}
                className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl"
              >
                {title}
              </motion.h2>
            ) : (
              <h2
                className="mt-2 text-4xl font-black tracking-tight sm:text-5xl"
                style={{ textShadow: `0 0 28px ${rank.color}66` }}
              >
                {words.map((word, w) => (
                  <React.Fragment key={w}>
                    {w > 0 && " "}
                    <span className="inline-block whitespace-nowrap">
                      {Array.from(word).map((letter, j) => {
                        const i = wordOffsets[w] + j;
                        return (
                          <motion.span
                            key={j}
                            // Cor por letra, do branco à cor da classe: degradê sem background-clip (que some com transform).
                            style={{ color: mix("#ffffff", rank.color, letters.length > 1 ? 0.15 + (i / (letters.length - 1)) * 0.85 : 1) }}
                            initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
                            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                            transition={{ delay: 0.12 + i * 0.045, duration: 0.5, ease: "easeOut" }}
                            className="inline-block"
                          >
                            {letter}
                          </motion.span>
                        );
                      })}
                    </span>
                  </React.Fragment>
                ))}
              </h2>
            )}

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.35 + letters.length * 0.045, duration: 0.6 }}
            >
              <p className="mt-1.5 font-mono text-sm text-zinc-300">
                {variant === "awakening" ? (
                  <>
                    Sua jornada começa no <span className="font-bold text-white">nível {level}</span>, classe{" "}
                    <span className="font-bold" style={{ color: rank.color }}>
                      {rank.name}
                    </span>
                    .
                  </>
                ) : (
                  <>Nível {level}</>
                )}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400">{rank.tagline}</p>
              <button
                ref={continueRef}
                type="button"
                onClick={close}
                className="mt-5 inline-flex cursor-pointer items-center justify-center rounded-xl px-6 py-2.5 text-sm font-bold text-zinc-950 transition-transform hover:scale-[1.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                style={{ background: `linear-gradient(120deg, #ffffff, ${rank.color})` }}
              >
                Continuar
              </button>
            </motion.div>
          </motion.div>
        </div>
      )}

      {!revealed && (
        <p className="pointer-events-none absolute inset-x-0 bottom-6 text-center text-[11px] text-white/35">
          Toque para pular
        </p>
      )}
    </div>,
    document.body
  );
}
