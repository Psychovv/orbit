"use client";

import React, { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { useJourneyUiState } from "@/features/journey/data/journey-store";
import { listBackgroundStars, setBackgroundStarHidden } from "@/shared/effects/star-field";
import {
  CROUCH_MS,
  DROWSY_AFTER_MS,
  EAT,
  PERCH_ATTRIBUTE,
  PERCH_CLIP_ATTRIBUTE,
  PROP_ACTIONS,
  SIDE_ACTIONS,
  actionDuration,
  clamp,
  eyeOffset,
  facingWithRoom,
  isPerchUsable,
  landingPerch,
  leapDuration,
  leapPosition,
  perchStand,
  phraseFor,
  pickNextAction,
  pickPerch,
  pickWalkTarget,
  planStarSnack,
  routePhrase,
  stepFall,
  type ClawdAction,
  type Facing,
  type Perch,
  type Viewport,
} from "../domain/behavior";
import { ClawdSprite, SPRITE_H, SPRITE_W } from "./clawd-sprite";
import styles from "./clawd.module.css";

const SCALE = 3;
const WIDTH = SPRITE_W * SCALE;
const HEIGHT = SPRITE_H * SCALE;
const SPRITE_BOX = { width: SPRITE_W * SCALE, height: SPRITE_H * SCALE };
const MARGIN = 12;
/** px/ms */
const WALK_SPEED = 0.05;
/** Mesmo evento do quasar de "dia completo" (src/shared/effects/quasar-event.tsx). */
const QUASAR_EVENT = "orbit:quasar";
const DRAG_THRESHOLD_PX = 5;
const GREETED_KEY = "orbit_clawd_greeted";
/** De cima de um card, chance de o próximo pulo ser para o chão (senão vai para outro card). */
const LEAP_DOWN_CHANCE = 0.5;
/** Ações no ar: sem card embaixo, ele não cai no meio delas. */
const AIRBORNE: ReadonlySet<ClawdAction> = new Set(["leap", "fall", "dangle", "balloon"]);
/** Subida com o balão, em px/ms. */
const BALLOON_RISE = 0.04;
/** Ações em que os olhos seguem o cursor (nas outras, a animação cuida deles). */
const TRACKS_CURSOR: ReadonlySet<ClawdAction> = new Set(["idle", "walk", "dance", "jump", "dangle", "fall"]);

type Align = "left" | "center" | "right";

interface Bubble {
  text: string;
  key: number;
  align: Align;
}

interface Sim {
  x: number;
  y: number;
  vy: number;
  fallFrom: number;
  target: number;
  /** Limites do chão (fora da barra lateral). Em cima de um card, valem os do card. */
  floorMinX: number;
  floorMaxX: number;
  /** Card em que ele está, e onde o card estava no último quadro (para acompanhar a rolagem). */
  perch: Element | null;
  perchLeft: number;
  leap: Leap | null;
  /** Plano em andamento (ir até a estrela e comê-la). */
  quest: Quest | null;
  /** Desfaz o lanche se ele for interrompido: devolve a estrela ao céu. */
  eatCleanup: (() => void) | null;
  actionStart: number;
  pathname: string;
  action: ClawdAction;
  facing: Facing;
  dragging: boolean;
  drowsy: boolean;
  reduced: boolean;
  lastActivity: number;
  mouseX: number;
  mouseY: number;
  eyeX: number;
  eyeY: number;
  timer: number;
  bubbleTimer: number;
}

interface Leap {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** Card de destino (`null`: o chão) e onde ele estava quando o pulo começou. */
  el: Element | null;
  elLeft: number;
  start: number;
  duration: number;
}

interface Quest {
  starId: number;
  star: { x: number; y: number };
  /** Card de onde ele come (`null`: o chão) e onde ele estava quando o plano foi feito. */
  perch: Element | null;
  perchRaw: number;
  x: number;
  y: number;
  steps: number;
}

/** Retângulo do card (cortado pelo contêiner com rolagem) e a borda esquerda real, para acompanhar a rolagem. */
type PerchRect = Perch & { raw: number };

interface StartOptions {
  target?: number;
  leap?: Leap;
}

interface Press {
  id: number;
  startX: number;
  startY: number;
  offsetX: number;
  offsetBottom: number;
}

interface Controls {
  say: (text: string, ms?: number) => void;
  react: (action: ClawdAction, phrase?: string | null) => void;
  /** Começa a ser arrastado, interrompendo o que estiver fazendo (até uma queda). */
  grab: () => void;
  updateBounds: () => void;
}

const noopSubscribe = () => () => {};

/** Mascote que passeia pela parte de baixo da tela. `sidebarWidth`: área da barra lateral no desktop, que ele evita. */
export function Clawd({ sidebarWidth }: { sidebarWidth: number }) {
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  return mounted ? <ClawdStage sidebarWidth={sidebarWidth} /> : null;
}

function ClawdStage({ sidebarWidth }: { sidebarWidth: number }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [action, setAction] = useState<ClawdAction>("wave");
  const [facing, setFacing] = useState<Facing>(1);
  const [dragging, setDragging] = useState(false);
  const [bubble, setBubble] = useState<Bubble | null>(null);
  const sidebarRef = useRef(sidebarWidth);
  const press = useRef<Press | null>(null);
  const controls = useRef<Controls | null>(null);
  const sim = useRef<Sim>({
    x: 0,
    y: 0,
    vy: 0,
    fallFrom: 0,
    target: 0,
    floorMinX: 0,
    floorMaxX: 0,
    perch: null,
    perchLeft: 0,
    leap: null,
    quest: null,
    eatCleanup: null,
    actionStart: 0,
    pathname: "",
    action: "wave",
    facing: 1,
    dragging: false,
    drowsy: false,
    reduced: false,
    lastActivity: 0,
    mouseX: -1e4,
    mouseY: -1e4,
    eyeX: 0,
    eyeY: 0,
    timer: 0,
    bubbleTimer: 0,
  });

  // Posição inicial antes da primeira pintura, para ele não piscar no canto.
  useLayoutEffect(() => {
    const s = sim.current;
    const desktop = window.matchMedia("(min-width: 768px)").matches;
    s.floorMinX = (desktop ? sidebarRef.current : 0) + MARGIN;
    s.floorMaxX = window.innerWidth - WIDTH - MARGIN;
    s.x = Math.round(s.floorMinX + Math.random() * Math.max(0, s.floorMaxX - s.floorMinX));
    if (rootRef.current) rootRef.current.style.transform = `translate3d(${s.x}px, 0, 0)`;
  }, []);

  useEffect(() => {
    const s = sim.current;
    const root = rootRef.current;
    if (!root) return;
    let bubbleKey = 0;
    let frame = 0;
    let last = performance.now();
    let hiddenAt = 0;
    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const desktopQuery = window.matchMedia("(min-width: 768px)");
    s.reduced = reducedQuery.matches;
    s.lastActivity = Date.now();

    const updateBounds = () => {
      s.floorMinX = (desktopQuery.matches ? sidebarRef.current : 0) + MARGIN;
      s.floorMaxX = window.innerWidth - WIDTH - MARGIN;
      // Saiu da tela (janela encolheu): volta na hora. Dentro dela, o próximo passeio corrige.
      s.x = clamp(s.x, 0, window.innerWidth - WIDTH);
    };

    const viewport = (): Viewport => ({
      width: window.innerWidth,
      height: window.innerHeight,
      headerBottom: document.querySelector("header")?.getBoundingClientRect().bottom ?? 0,
    });
    const perchElements = () => Array.from(document.querySelectorAll(`[${PERCH_ATTRIBUTE}]`));
    const rectOf = (el: Element): PerchRect => {
      const rect = el.getBoundingClientRect();
      let left = rect.left;
      let right = rect.right;
      const clip = el.parentElement?.closest(`[${PERCH_CLIP_ATTRIBUTE}]`);
      if (clip) {
        const box = clip.getBoundingClientRect();
        left = Math.max(left, box.left);
        right = Math.min(right, box.right);
      }
      return { left, right, top: rect.top, raw: rect.left };
    };

    /** Por onde ele pode andar agora: o chão ou o card em que está. */
    const walkBounds = () => {
      if (!s.perch) return { minX: s.floorMinX, maxX: s.floorMaxX };
      const stand = perchStand(rectOf(s.perch), viewport(), SPRITE_BOX);
      return { minX: stand.minX, maxX: stand.maxX };
    };

    /** Destino do próximo pulo: outro card ou, de cima de um card, às vezes o chão. `null`: nenhum card serve. */
    const planLeap = (): Leap | null => {
      const elements = perchElements();
      const perches = elements.map(rectOf);
      const current = s.perch ? elements.indexOf(s.perch) : -1;
      const toFloor = (): Pick<Leap, "toX" | "toY" | "el" | "elLeft"> => ({
        toX: clamp(s.x + (Math.random() * 2 - 1) * 160, s.floorMinX, s.floorMaxX),
        toY: 0,
        el: null,
        elLeft: 0,
      });
      let target: Pick<Leap, "toX" | "toY" | "el" | "elLeft"> | null = null;
      if (s.perch && Math.random() < LEAP_DOWN_CHANCE) {
        target = toFloor();
      } else {
        const pick = pickPerch(perches, { x: s.x, y: s.y }, viewport(), SPRITE_BOX, Math.random, current);
        if (pick) target = { toX: pick.x, toY: pick.y, el: elements[pick.index], elLeft: perches[pick.index].raw };
        else if (s.perch) target = toFloor();
      }
      if (!target) return null;
      return {
        ...target,
        fromX: s.x,
        fromY: s.y,
        start: performance.now(),
        duration: leapDuration(target.toX - s.x, target.toY - s.y),
      };
    };

    const canLeapUp = () => {
      const vp = viewport();
      return perchElements().some((el) => el !== s.perch && isPerchUsable(rectOf(el), vp, SPRITE_BOX));
    };


    /** Estrela do fundo ao alcance e de onde comê-la. `null`: nenhuma serve agora. */
    const findSnack = (): Quest | null => {
      const stars = listBackgroundStars().filter((star) => star.size > 0.9);
      if (stars.length === 0) return null;
      const elements = perchElements();
      const perches = elements.map(rectOf);
      const plan = planStarSnack(stars, perches, viewport(), SPRITE_BOX, { minX: s.floorMinX, maxX: s.floorMaxX });
      if (!plan) return null;
      const star = stars[plan.starIndex];
      return {
        starId: star.id,
        star: { x: star.x, y: star.y },
        perch: plan.perchIndex === null ? null : elements[plan.perchIndex],
        perchRaw: plan.perchIndex === null ? 0 : perches[plan.perchIndex].raw,
        x: plan.x,
        y: plan.y,
        steps: 0,
      };
    };

    /** Próximo passo até a estrela: pular para o card dela, andar até debaixo dela ou comer. */
    const pursue = (quest: Quest) => {
      if (quest.perch === s.perch) {
        if (Math.abs(s.x - quest.x) <= 6) start("eat", null);
        else start("walk", null, { target: quest.x });
        return;
      }
      const rect = quest.perch ? rectOf(quest.perch) : null;
      const toY = rect ? window.innerHeight - rect.top : 0;
      const toX = rect ? quest.x + rect.raw - quest.perchRaw : quest.x;
      start("leap", null, {
        leap: {
          fromX: s.x,
          fromY: s.y,
          toX,
          toY,
          el: quest.perch,
          elLeft: rect?.raw ?? 0,
          start: performance.now(),
          duration: leapDuration(toX - s.x, toY - s.y),
        },
      });
    };

    /** Come a estrela e devolve. Devolve a função que desfaz tudo se ele for interrompido. */
    const runSnack = (quest: Quest) => {
      const timers: number[] = [];
      let flying: HTMLElement | null = null;
      let hidden = false;
      const mouth = () => ({ x: s.x + WIDTH / 2, y: window.innerHeight - s.y - 5 * SCALE });
      const fly = (from: { x: number; y: number }, to: { x: number; y: number }, ms: number, easing: string, grow: boolean) => {
        flying?.remove();
        const el = document.createElement("div");
        el.className = styles.flyingStar;
        el.setAttribute("aria-hidden", "true");
        document.body.appendChild(el);
        flying = el;
        const [a, b] = grow ? [0.4, 1.4] : [1.4, 0.4];
        return el.animate(
          [
            { transform: `translate(${from.x}px, ${from.y}px) scale(${a})` },
            { transform: `translate(${to.x}px, ${to.y}px) scale(${b})` },
          ],
          { duration: ms, easing, fill: "forwards" }
        );
      };
      const restore = () => {
        flying?.remove();
        flying = null;
        if (hidden) setBackgroundStarHidden(quest.starId, false);
        hidden = false;
      };

      timers.push(
        window.setTimeout(() => {
          setBackgroundStarHidden(quest.starId, true);
          hidden = true;
          fly(quest.star, mouth(), EAT.inhaleMs, "cubic-bezier(0.5, 0, 0.9, 0.6)", false).onfinish = () => {
            flying?.remove();
            flying = null;
            say("nhac!", 1200);
          };
        }, EAT.inhaleAt)
      );
      timers.push(
        window.setTimeout(() => {
          const line = phraseFor("eat", Math.random);
          if (line) say(line, 1800);
        }, 2900)
      );
      timers.push(
        window.setTimeout(() => {
          fly(mouth(), quest.star, EAT.spitMs, "cubic-bezier(0.1, 0.6, 0.3, 1)", true).onfinish = () => {
            restore();
            say("devolvi, tá?", 1800);
          };
        }, EAT.spitAt)
      );

      return () => {
        timers.forEach((timer) => window.clearTimeout(timer));
        restore();
      };
    };

    /** Solto no ar (o balão estourou, levou um susto no meio de um pulo): cai. */
    const startFalling = (phrase: string | null) => {
      s.perch = null;
      s.vy = 0;
      s.fallFrom = s.y;
      start("fall", phrase);
    };

    const setFacingTo = (next: Facing) => {
      s.facing = next;
      setFacing(next);
    };

    const say = (text: string, ms = 2800) => {
      const align: Align = s.x > window.innerWidth - 150 ? "right" : s.x < 90 ? "left" : "center";
      setBubble({ text, key: ++bubbleKey, align });
      window.clearTimeout(s.bubbleTimer);
      s.bubbleTimer = window.setTimeout(() => setBubble(null), ms);
    };

    const next = () => {
      if (s.action === "balloon") return startFalling("POP!");

      if (s.quest) {
        const quest = s.quest;
        const reachable = quest.perch === null || quest.perch.isConnected;
        if (reachable && ++quest.steps <= 3) return pursue(quest);
        s.quest = null;
      }

      const { minX, maxX } = walkBounds();
      const outOfBounds = s.x < minX - 1 || s.x > maxX + 1;
      const inactiveMs = Date.now() - s.lastActivity;
      const perched = s.perch !== null;
      const snack = outOfBounds || s.reduced ? null : findSnack();
      const chosen = outOfBounds
        ? "walk"
        : pickNextAction(s.action, Math.random, {
            reducedMotion: s.reduced,
            inactiveMs,
            perched,
            canLeap: !perched && !s.reduced && canLeapUp(),
            canSnack: snack !== null,
            pathname: s.pathname,
          });
      if (chosen === "snack" && snack) {
        s.quest = snack;
        const phrase = phraseFor("snack", Math.random);
        if (phrase) say(phrase);
        return pursue(snack);
      }
      s.drowsy = chosen === "sleep" && inactiveMs >= DROWSY_AFTER_MS;
      start(chosen);
    };

    const start = (
      nextAction: ClawdAction,
      phrase: string | null = phraseFor(nextAction, Math.random),
      options: StartOptions = {}
    ) => {
      let leap: Leap | null = null;
      if (nextAction === "leap") {
        leap = options.leap ?? planLeap();
        // Nenhum card à vista (rolou a página, trocou de tela): passeia no lugar.
        if (!leap) return start("walk");
      }

      window.clearTimeout(s.timer);
      if (s.eatCleanup) {
        s.eatCleanup();
        s.eatCleanup = null;
      }
      s.action = nextAction;
      s.actionStart = performance.now();
      setAction(nextAction);

      if (nextAction === "walk") {
        const { minX, maxX } = walkBounds();
        s.target = options.target ?? pickWalkTarget(s.x, minX, maxX, Math.random);
        setFacingTo(s.target >= s.x ? 1 : -1);
        // Rede de segurança: se algo travar o passeio, segue a vida.
        s.timer = window.setTimeout(next, 30_000);
      } else if (leap) {
        s.leap = leap;
        s.perch = null;
        setFacingTo(leap.toX >= s.x ? 1 : -1);
      } else if (nextAction === "eat" && s.quest) {
        const quest = s.quest;
        s.quest = null;
        setFacingTo(quest.star.x >= s.x + WIDTH / 2 ? 1 : -1);
        s.eatCleanup = runSnack(quest);
      } else if (nextAction === "balloon") {
        // Sai do card: o balão leva ele para cima.
        s.perch = null;
      } else if (PROP_ACTIONS.has(nextAction) || SIDE_ACTIONS.has(nextAction)) {
        const { minX, maxX } = walkBounds();
        setFacingTo(facingWithRoom(s.x, minX, maxX));
      }

      if (phrase) say(phrase);
      const ms = actionDuration(nextAction, Math.random);
      if (ms !== null) s.timer = window.setTimeout(next, ms);
    };

    const react = (reaction: ClawdAction, phrase: string | null = null) => {
      if (s.dragging || s.action === "fall") {
        if (phrase) say(phrase);
        return;
      }
      s.drowsy = false;
      s.quest = null;
      start(reaction, phrase);
    };

    const grab = () => {
      s.drowsy = false;
      s.perch = null;
      s.leap = null;
      s.quest = null;
      start("dangle", "uaaau!");
      s.dragging = true;
    };

    controls.current = { say, react, grab, updateBounds };

    const tick = (now: number) => {
      const dt = Math.min(48, now - last);
      last = now;

      if (!s.dragging) {
        // Em cima de um card: acompanha a rolagem e as mudanças de layout; cai se o card sumir.
        if (s.perch && s.action !== "leap" && s.action !== "fall") {
          const rect = s.perch.isConnected ? rectOf(s.perch) : null;
          if (!rect || !isPerchUsable(rect, viewport(), SPRITE_BOX)) {
            // Perdeu o apoio (card sumiu ou saiu da tela): cai.
            startFalling(null);
          } else {
            const shift = rect.raw - s.perchLeft;
            s.x += shift;
            s.target += shift;
            s.perchLeft = rect.raw;
            s.y = window.innerHeight - rect.top;
          }
        }

        if (s.action === "walk") {
          const distance = s.target - s.x;
          const stepPx = WALK_SPEED * dt;
          if (Math.abs(distance) <= stepPx) {
            s.x = s.target;
            next();
          } else {
            s.x += Math.sign(distance) * stepPx;
          }
        } else if (s.action === "leap" && s.leap) {
          const leap = s.leap;
          const elapsed = now - leap.start - CROUCH_MS;
          if (elapsed >= 0) {
            // O card pode ter se mexido no meio do pulo (rolagem): mira onde ele está agora.
            let to = { x: leap.toX, y: leap.toY };
            if (leap.el && !leap.el.isConnected) leap.el = null;
            if (leap.el) {
              const rect = rectOf(leap.el);
              to = { x: leap.toX + rect.raw - leap.elLeft, y: window.innerHeight - rect.top };
            } else if (leap.toY !== 0) {
              to = { x: leap.toX, y: 0 };
            }
            const t = elapsed / leap.duration;
            const position = leapPosition({ x: leap.fromX, y: leap.fromY }, to, t);
            s.x = position.x;
            s.y = position.y;
            if (t >= 1) {
              s.leap = null;
              s.y = to.y;
              if (leap.el) {
                s.perch = leap.el;
                s.perchLeft = rectOf(leap.el).raw;
              }
              start("land", null);
            }
          }
        } else if (s.action === "balloon") {
          const elapsed = now - s.actionStart;
          if (elapsed > 400) {
            const ceiling = window.innerHeight - viewport().headerBottom - HEIGHT - 80;
            s.y = Math.min(s.y + BALLOON_RISE * dt, Math.max(s.y, ceiling));
            s.x = clamp(s.x + Math.sin(elapsed / 450) * 0.03 * dt, 0, window.innerWidth - WIDTH);
          }
        } else if (s.action === "fall") {
          const prevY = s.y;
          const result = stepFall(s, dt);
          const elements = perchElements();
          const perches = elements.map(rectOf);
          const hit = landingPerch(perches, s.x, prevY, result.y, viewport(), SPRITE_BOX);
          const landingY = hit === null ? result.y : window.innerHeight - perches[hit].top;
          const ouch = s.fallFrom - landingY > 160 ? "uff!" : null;
          if (hit !== null) {
            // Caiu em cima de um card no caminho (ou foi solto sobre um).
            s.perch = elements[hit];
            s.perchLeft = perches[hit].raw;
            s.y = landingY;
            s.vy = 0;
            start("land", ouch);
          } else {
            s.y = result.y;
            s.vy = result.vy;
            if (result.landed) start("land", ouch);
          }
        }
      }

      // No ar sem estar pulando, caindo ou de balão (um clique no meio do voo, por exemplo): cai.
      if (!s.dragging && !s.perch && s.y > 0.5 && !AIRBORNE.has(s.action)) startFalling(null);

      root.style.transform = `translate3d(${Math.round(s.x)}px, ${-Math.round(s.y)}px, 0)`;

      let eye = { x: 0, y: 0 };
      if (TRACKS_CURSOR.has(s.action)) {
        const cx = s.x + WIDTH / 2;
        const cy = window.innerHeight - s.y - HEIGHT * 0.6;
        eye = eyeOffset(s.mouseX - cx, s.mouseY - cy);
      }
      const eyeX = eye.x * s.facing;
      if (eyeX !== s.eyeX || eye.y !== s.eyeY) {
        s.eyeX = eyeX;
        s.eyeY = eye.y;
        root.style.setProperty("--eye-x", `${eyeX}px`);
        root.style.setProperty("--eye-y", `${eye.y}px`);
      }

      frame = requestAnimationFrame(tick);
    };

    const onActivity = () => {
      s.lastActivity = Date.now();
      if (s.action === "sleep" && s.drowsy) react("idle", "!");
    };

    const onPointerMove = (event: PointerEvent) => {
      s.mouseX = event.clientX;
      s.mouseY = event.clientY;
      onActivity();
    };

    const onVisibility = () => {
      if (document.hidden) {
        hiddenAt = Date.now();
      } else if (hiddenAt && Date.now() - hiddenAt > 60_000) {
        react("wave", "voltou!");
      }
    };

    const onQuasar = () => window.setTimeout(() => react("celebrate", "DIA COMPLETO!"), 1200);
    const onReducedChange = () => (s.reduced = reducedQuery.matches);

    updateBounds();
    // Apresenta-se uma vez por sessão do navegador; nas outras cargas só acena.
    let greeted = false;
    try {
      greeted = window.sessionStorage.getItem(GREETED_KEY) === "1";
      window.sessionStorage.setItem(GREETED_KEY, "1");
    } catch {}
    start("wave", greeted ? null : "oi! eu sou o Clawd");
    frame = requestAnimationFrame(tick);

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("keydown", onActivity);
    window.addEventListener("resize", updateBounds);
    window.addEventListener(QUASAR_EVENT, onQuasar);
    document.addEventListener("visibilitychange", onVisibility);
    reducedQuery.addEventListener("change", onReducedChange);
    desktopQuery.addEventListener("change", updateBounds);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(s.timer);
      s.eatCleanup?.();
      s.eatCleanup = null;
      window.clearTimeout(s.bubbleTimer);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("keydown", onActivity);
      window.removeEventListener("resize", updateBounds);
      window.removeEventListener(QUASAR_EVENT, onQuasar);
      document.removeEventListener("visibilitychange", onVisibility);
      reducedQuery.removeEventListener("change", onReducedChange);
      desktopQuery.removeEventListener("change", updateBounds);
      controls.current = null;
    };
  }, []);

  // Barra lateral recolhida ou aberta: muda a área por onde ele anda.
  useEffect(() => {
    sidebarRef.current = sidebarWidth;
    controls.current?.updateBounds();
  }, [sidebarWidth]);

  // Comenta a página nova (menos na primeira, que já tem o "oi").
  const pathname = usePathname();
  const firstPath = useRef(pathname);
  useEffect(() => {
    sim.current.pathname = pathname;
    if (pathname === firstPath.current) return;
    firstPath.current = "";
    const phrase = routePhrase(pathname, Math.random);
    if (phrase) controls.current?.react("look", phrase);
  }, [pathname]);

  // Comemora o XP ganho.
  const { gain } = useJourneyUiState();
  const lastGain = useRef(gain?.key ?? null);
  useEffect(() => {
    if (!gain || gain.key === lastGain.current) return;
    lastGain.current = gain.key;
    controls.current?.react("celebrate", `+${gain.xp} XP!`);
  }, [gain]);

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const s = sim.current;
    event.currentTarget.setPointerCapture(event.pointerId);
    press.current = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: event.clientX - s.x,
      offsetBottom: window.innerHeight - event.clientY - s.y,
    };
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const p = press.current;
    if (!p || p.id !== event.pointerId) return;
    const s = sim.current;
    if (!s.dragging) {
      if (Math.hypot(event.clientX - p.startX, event.clientY - p.startY) < DRAG_THRESHOLD_PX) return;
      controls.current?.grab();
      setDragging(true);
    }
    s.x = clamp(event.clientX - p.offsetX, 0, window.innerWidth - WIDTH);
    s.y = clamp(window.innerHeight - event.clientY - p.offsetBottom, 0, window.innerHeight - HEIGHT);
  };

  const release = (event: React.PointerEvent<HTMLDivElement>) => {
    const p = press.current;
    if (!p || p.id !== event.pointerId) return;
    press.current = null;
    const s = sim.current;
    if (s.dragging) {
      s.dragging = false;
      setDragging(false);
      s.vy = 0;
      s.fallFrom = s.y;
      controls.current?.react(s.y > 1 ? "fall" : "land");
    } else if (event.type === "pointerup") {
      controls.current?.react("pet", phraseFor("pet", Math.random));
    }
  };

  return (
    <div ref={rootRef} className={styles.root} style={{ width: WIDTH, height: HEIGHT }} data-dragging={dragging} data-testid="clawd" aria-hidden="true">
      {bubble ? (
        <div
          key={bubble.key}
          data-align={bubble.align}
          className={`${styles.bubble} rounded-md border border-zinc-200 bg-white/95 px-1.5 py-0.5 font-mono text-[10px] font-medium leading-tight text-zinc-800 shadow-sm dark:border-zinc-700 dark:bg-[#1a1530]/95 dark:text-zinc-100`}
        >
          {bubble.text}
        </div>
      ) : null}

      {action === "sleep" ? (
        <div className="font-mono text-[11px] text-brand-soft">
          {["z", "z", "Z"].map((z, i) => (
            <span key={i} className={styles.floaty} style={{ left: WIDTH * 0.62 }}>
              {z}
            </span>
          ))}
        </div>
      ) : null}

      {action === "dance" ? (
        <div className="text-sm text-brand">
          {["♪", "♫", "♪"].map((note, i) => (
            <span
              key={i}
              className={styles.floaty}
              style={{ left: i === 1 ? -6 : WIDTH - 6, "--drift": i === 1 ? "-10px" : "10px" } as React.CSSProperties}
            >
              {note}
            </span>
          ))}
        </div>
      ) : null}

      <div
        className={styles.hit}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <div className={styles.flip} data-facing={facing}>
          <ClawdSprite action={action} scale={SCALE} />
        </div>
      </div>
    </div>
  );
}
