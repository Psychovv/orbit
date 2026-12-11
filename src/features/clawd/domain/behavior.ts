/**
 * Cérebro do Clawd: escolhe o que ele faz a seguir, por quanto tempo e o que ele fala.
 * Tudo puro (o sorteio entra como `random`), para os testes fixarem o resultado.
 */

export type Random = () => number;

/** Ações que o próprio Clawd escolhe sozinho. */
export const BRAIN_ACTIONS = [
  "walk",
  "idle",
  "look",
  "inspect",
  "jump",
  "computer",
  "telescope",
  "coffee",
  "read",
  "dance",
  "sleep",
  "wave",
] as const;

export type BrainAction = (typeof BRAIN_ACTIONS)[number];

/** Reações a algo de fora (clique, arrastar, XP, dia completo). */
export type ReactionAction = "celebrate" | "pet" | "dangle" | "fall" | "land";

export type ClawdAction = BrainAction | ReactionAction;

const WEIGHTS: Record<BrainAction, number> = {
  walk: 30,
  idle: 10,
  look: 8,
  inspect: 6,
  jump: 6,
  computer: 10,
  telescope: 7,
  coffee: 6,
  read: 6,
  dance: 4,
  sleep: 3,
  wave: 4,
};

/** Ações que tiram o Clawd do lugar ou chacoalham a tela: fora quando o sistema pede menos movimento. */
const MOTION_HEAVY: ReadonlySet<BrainAction> = new Set(["walk", "jump", "dance"]);

/** Ações com um objeto ao lado (mesa, telescópio): precisam de espaço para o lado em que ele olha. */
export const PROP_ACTIONS: ReadonlySet<ClawdAction> = new Set(["computer", "telescope"]);

/** Duração de um pulo (a animação em CSS usa o mesmo valor). */
export const HOP_MS = 600;

const DURATIONS: Record<Exclude<ClawdAction, "walk" | "fall" | "dangle">, [number, number]> = {
  idle: [2500, 5000],
  look: [3000, 4500],
  inspect: [4000, 6500],
  jump: [HOP_MS * 2, HOP_MS * 4],
  computer: [7000, 12000],
  telescope: [6000, 9000],
  coffee: [6000, 9000],
  read: [7000, 11000],
  dance: [4000, 6000],
  sleep: [9000, 15000],
  wave: [2000, 2600],
  celebrate: [HOP_MS * 4, HOP_MS * 4],
  pet: [HOP_MS + 400, HOP_MS + 400],
  land: [350, 350],
};

/** Sem mexer no mouse nem no teclado por esse tempo, o Clawd vai dormir. */
export const DROWSY_AFTER_MS = 90_000;

export interface PickOptions {
  reducedMotion?: boolean;
  /** Há quanto tempo a pessoa não mexe em nada. */
  inactiveMs?: number;
}

/** Sorteia a próxima ação, pelo peso, sem repetir a anterior (andar pode repetir). */
export function pickNextAction(previous: ClawdAction | null, random: Random, options: PickOptions = {}): BrainAction {
  if ((options.inactiveMs ?? 0) >= DROWSY_AFTER_MS) return "sleep";

  const candidates = BRAIN_ACTIONS.filter(
    (action) => (action === "walk" || action !== previous) && !(options.reducedMotion && MOTION_HEAVY.has(action))
  );
  const total = candidates.reduce((sum, action) => sum + WEIGHTS[action], 0);
  let roll = random() * total;
  for (const action of candidates) {
    roll -= WEIGHTS[action];
    if (roll < 0) return action;
  }
  return candidates[candidates.length - 1];
}

/** Quanto tempo a ação dura, em ms. Andar, cair e ser arrastado acabam por conta própria: `null`. */
export function actionDuration(action: ClawdAction, random: Random): number | null {
  if (action === "walk" || action === "fall" || action === "dangle") return null;
  const [min, max] = DURATIONS[action];
  if (action === "jump") {
    const hops = Math.round(min / HOP_MS + random() * ((max - min) / HOP_MS));
    return hops * HOP_MS;
  }
  return Math.round(min + random() * (max - min));
}

export function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.min(max, Math.max(min, value));
}

/** Menor caminhada que vale a pena: abaixo disso ele só daria um passinho. */
export const MIN_WALK_PX = 80;

/** Para onde andar: um ponto dentro dos limites, longe o bastante de onde ele está. */
export function pickWalkTarget(x: number, minX: number, maxX: number, random: Random): number {
  const span = maxX - minX;
  if (span <= MIN_WALK_PX) return clamp(minX + random() * span, minX, maxX);
  for (let attempt = 0; attempt < 6; attempt++) {
    const target = minX + random() * span;
    if (Math.abs(target - x) >= MIN_WALK_PX) return Math.round(target);
  }
  // Sem sorte no sorteio: vai para o lado com mais espaço.
  return x - minX > maxX - x ? minX : maxX;
}

export type Facing = 1 | -1;

/** Lado para o qual ele olha ao montar a mesa ou o telescópio: o que tem mais espaço. */
export function facingWithRoom(x: number, minX: number, maxX: number): Facing {
  return maxX - x >= x - minX ? 1 : -1;
}

/** Gravidade da queda depois de ser solto, em px/ms². */
export const GRAVITY = 0.0028;

export interface FallState {
  /** Altura acima do chão, em px. */
  y: number;
  /** Velocidade para baixo, em px/ms. */
  vy: number;
}

/** Um passo da queda livre. `landed` quando chega no chão. */
export function stepFall({ y, vy }: FallState, dtMs: number): FallState & { landed: boolean } {
  const nextVy = vy + GRAVITY * dtMs;
  const nextY = y - nextVy * dtMs;
  if (nextY <= 0) return { y: 0, vy: 0, landed: true };
  return { y: nextY, vy: nextVy, landed: false };
}

/** Para onde os olhos apontam (em pixels do sprite, -1 a 1) olhando para o cursor. */
export function eyeOffset(dx: number, dy: number, radius = 320): { x: number; y: number } {
  if (Math.hypot(dx, dy) > radius) return { x: 0, y: 0 };
  const axis = (d: number) => (Math.abs(d) < 24 ? 0 : Math.sign(d));
  return { x: axis(dx), y: axis(dy) };
}

const PHRASES: Partial<Record<ClawdAction, { chance: number; lines: string[] }>> = {
  computer: {
    chance: 0.7,
    lines: [
      "compilando…",
      "só mais um commit",
      "funciona na minha máquina",
      "rodando os testes…",
      "achei o bug!",
      "git push",
      "npm install… ainda",
    ],
  },
  telescope: {
    chance: 0.7,
    lines: ["uma estrela nova!", "olha, um cometa!", "que galáxia é aquela?", "Plutão ainda conta?"],
  },
  coffee: { chance: 0.5, lines: ["café é vida", "ahh…", "mais um golinho"] },
  read: { chance: 0.5, lines: ["hmm, interessante…", "capítulo 3…", "não conta o final!"] },
  look: { chance: 0.5, lines: ["hmm?", "o que é aquilo?", "ouvi alguma coisa…"] },
  inspect: { chance: 0.6, lines: ["investigando…", "uma pista!", "elementar."] },
  wave: { chance: 1, lines: ["oi!", "olá!", "e aí?"] },
  dance: { chance: 0.4, lines: ["♪ ♫", "bora!"] },
  pet: {
    chance: 1,
    lines: ["ei!", "isso faz cócegas", "tô ocupado aqui…", "beep boop", "me arrasta!", "<3", "oi de novo!"],
  },
};

/** Fala ao começar uma ação, às vezes. `null` quando ele fica quieto. */
export function phraseFor(action: ClawdAction, random: Random): string | null {
  const entry = PHRASES[action];
  if (!entry || random() >= entry.chance) return null;
  return entry.lines[Math.floor(random() * entry.lines.length) % entry.lines.length];
}

const ROUTE_PHRASES: Array<[prefix: string, lines: string[]]> = [
  ["/tasks", ["bora riscar umas tarefas!", "uma de cada vez", "qual é a próxima?"]],
  ["/finance", ["de olho no saldo", "guardou algo esse mês?", "cadê meu cafezinho no orçamento?"]],
  ["/habits", ["já bebeu água hoje?", "constância > intensidade", "mais um dia na sequência!"]],
  ["/journey", ["olha esse XP!", "rumo ao quasar", "subindo de nível…"]],
  ["/settings", ["mexendo nas configs, é?", "não me desliga, hein"]],
];

/** Comentário ao chegar numa página. */
export function routePhrase(pathname: string, random: Random): string | null {
  const match = ROUTE_PHRASES.find(([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  if (!match) return pathname === "/" ? "de volta ao hub!" : null;
  const lines = match[1];
  return lines[Math.floor(random() * lines.length) % lines.length];
}
