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
  "leap",
  "snack",
  "workout",
  "juggle",
  "balloon",
  "meditate",
  "yawn",
  "checklist",
  "coin",
  "water",
] as const;

export type BrainAction = (typeof BRAIN_ACTIONS)[number];

/**
 * Reações a algo de fora (clique, arrastar, XP, dia completo) e etapas de um plano:
 * `eat` é a hora em que ele come a estrela, depois de chegar perto dela.
 */
export type ReactionAction = "celebrate" | "pet" | "dangle" | "fall" | "land" | "eat";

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
  leap: 25,
  snack: 7,
  workout: 4,
  juggle: 5,
  balloon: 4,
  meditate: 4,
  yawn: 3,
  checklist: 4,
  coin: 4,
  water: 4,
};

/** Na página do módulo, as ações que combinam com ele saem com mais frequência. */
const ROUTE_FAVORITES: Array<[prefix: string, actions: BrainAction[]]> = [
  ["/tasks", ["checklist", "computer"]],
  ["/finance", ["coin"]],
  ["/habits", ["workout", "water", "meditate"]],
  ["/journey", ["telescope", "snack"]],
];
const FAVORITE_BOOST = 3;

function routeFavorites(pathname: string | undefined): BrainAction[] {
  if (!pathname) return [];
  return ROUTE_FAVORITES.find(([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`))?.[1] ?? [];
}

/** Ações que tiram o Clawd do lugar ou chacoalham a tela: fora quando o sistema pede menos movimento. */
const MOTION_HEAVY: ReadonlySet<BrainAction> = new Set(["walk", "jump", "dance", "leap", "snack", "balloon"]);

/** Ações com um objeto ao lado (mesa, telescópio): precisam de espaço para o lado em que ele olha. */
export const PROP_ACTIONS: ReadonlySet<ClawdAction> = new Set(["computer", "telescope"]);

/** Ações com algo pequeno de um lado (prancheta, regador): viram para o lado com mais espaço, mas cabem num card. */
export const SIDE_ACTIONS: ReadonlySet<ClawdAction> = new Set(["checklist", "water", "coin"]);

/** Duração de um pulo (a animação em CSS usa o mesmo valor). */
export const HOP_MS = 600;

/** Tempo de cada etapa do lanche de estrela (a animação em CSS usa os mesmos valores). */
export const EAT = {
  inhaleAt: 500,
  inhaleMs: 700,
  spitAt: 4300,
  spitMs: 650,
  total: 5600,
} as const;

const DURATIONS: Record<Exclude<ClawdAction, "walk" | "fall" | "dangle" | "leap" | "snack">, [number, number]> = {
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
  eat: [EAT.total, EAT.total],
  workout: [4800, 7200],
  juggle: [4800, 7200],
  balloon: [3800, 5200],
  meditate: [6000, 9000],
  yawn: [2400, 2400],
  checklist: [4800, 6400],
  coin: [3600, 4800],
  water: [5000, 6000],
};

/** Sem mexer no mouse nem no teclado por esse tempo, o Clawd vai dormir. */
export const DROWSY_AFTER_MS = 90_000;

export interface PickOptions {
  reducedMotion?: boolean;
  /** Há quanto tempo a pessoa não mexe em nada. */
  inactiveMs?: number;
  /** Está em cima de um card: sem mesa nem telescópio, que não cabem. */
  perched?: boolean;
  /** Há um card para onde pular (do chão). De cima de um card, sempre dá para pular para o chão. */
  canLeap?: boolean;
  /** Há uma estrela do fundo ao alcance para o lanche. */
  canSnack?: boolean;
  /** Página aberta: as ações do módulo pesam mais. */
  pathname?: string;
}

/** Sorteia a próxima ação, pelo peso, sem repetir a anterior (andar pode repetir). */
export function pickNextAction(previous: ClawdAction | null, random: Random, options: PickOptions = {}): BrainAction {
  if ((options.inactiveMs ?? 0) >= DROWSY_AFTER_MS) return "sleep";

  const candidates = BRAIN_ACTIONS.filter((action) => {
    if (action !== "walk" && action === previous) return false;
    if (options.reducedMotion && MOTION_HEAVY.has(action)) return false;
    if (options.perched && PROP_ACTIONS.has(action)) return false;
    if (action === "leap" && !options.perched && !options.canLeap) return false;
    if (action === "snack" && !options.canSnack) return false;
    return true;
  });
  const favorites = routeFavorites(options.pathname);
  const weight = (action: BrainAction) => WEIGHTS[action] * (favorites.includes(action) ? FAVORITE_BOOST : 1);
  const total = candidates.reduce((sum, action) => sum + weight(action), 0);
  let roll = random() * total;
  for (const action of candidates) {
    roll -= weight(action);
    if (roll < 0) return action;
  }
  return candidates[candidates.length - 1];
}

/** Quanto tempo a ação dura, em ms. Andar, pular para um card, cair e ser arrastado acabam por conta própria: `null`. */
export function actionDuration(action: ClawdAction, random: Random): number | null {
  if (action === "walk" || action === "leap" || action === "fall" || action === "dangle" || action === "snack") return null;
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
  leap: { chance: 0.3, lines: ["upa!", "hop!", "lá vou eu!"] },
  snack: { chance: 0.7, lines: ["que fome…", "uma estrelinha…", "petisco cósmico!"] },
  eat: { chance: 1, lines: ["crocante!", "gosto de nebulosa", "picante!", "brilhando por dentro"] },
  workout: { chance: 0.7, lines: ["agachamento!", "sem dor, sem ganho", "mais uma série!", "olha o shape"] },
  juggle: { chance: 0.5, lines: ["olha só!", "três planetas!", "não cai, não cai…"] },
  balloon: { chance: 0.6, lines: ["weeee!", "tô voando!", "ai, a altura…"] },
  meditate: { chance: 0.6, lines: ["ommm…", "paz interior", "respira…"] },
  yawn: { chance: 0.5, lines: ["aaahh…", "que sono…"] },
  checklist: { chance: 0.6, lines: ["anotado!", "feito, feito, feito", "mais uma riscada"] },
  coin: { chance: 0.5, lines: ["cara ou coroa?", "deu cara!", "deu coroa!", "guardando um trocado"] },
  water: { chance: 0.6, lines: ["cresce, plantinha!", "hábito regado", "um dia de cada vez"] },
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

/* ---------- Cards (poleiros) ---------- */

/** Atributo que marca um elemento onde o Clawd pode subir. */
export const PERCH_ATTRIBUTE = "data-clawd-perch";
/** Contêiner com rolagem lateral (colunas da semana): o card só conta na parte visível dele. */
export const PERCH_CLIP_ATTRIBUTE = "data-clawd-clip";

/** Retângulo de um card na tela, em px a partir do canto de cima da janela. */
export interface Perch {
  left: number;
  right: number;
  top: number;
}

export interface Viewport {
  width: number;
  height: number;
  /** Base do cabeçalho fixo: card escondido atrás dele não conta. */
  headerBottom: number;
}

export interface SpriteBox {
  width: number;
  height: number;
}

/** Card visível, largo o bastante e com espaço para ele em pé acima, sem passar do cabeçalho. */
export function isPerchUsable(perch: Perch, viewport: Viewport, sprite: SpriteBox): boolean {
  return (
    perch.right - perch.left >= sprite.width + 16 &&
    perch.top - sprite.height >= viewport.headerBottom + 4 &&
    perch.top <= viewport.height - 40 &&
    perch.right > 0 &&
    perch.left < viewport.width
  );
}

/** Onde ele fica em cima de um card: limites para o canto esquerdo do sprite e altura acima do chão. */
export function perchStand(perch: Perch, viewport: Viewport, sprite: SpriteBox) {
  return {
    minX: perch.left + 4,
    maxX: Math.max(perch.left + 4, perch.right - sprite.width - 4),
    y: viewport.height - perch.top,
  };
}

/**
 * Sorteia um card para pular, de preferência perto de onde ele está.
 * `from.y` é a altura acima do chão. Devolve o índice e o ponto de pouso, ou `null` se nenhum serve.
 */
export function pickPerch(
  perches: Perch[],
  from: { x: number; y: number },
  viewport: Viewport,
  sprite: SpriteBox,
  random: Random,
  exclude = -1
): { index: number; x: number; y: number } | null {
  const options = perches.flatMap((perch, index) => {
    if (index === exclude || !isPerchUsable(perch, viewport, sprite)) return [];
    const stand = perchStand(perch, viewport, sprite);
    const nearestX = clamp(from.x, stand.minX, stand.maxX);
    const distance = Math.hypot(nearestX - from.x, stand.y - from.y);
    return [{ index, stand, weight: 1 / (1 + distance / 200) }];
  });
  if (options.length === 0) return null;

  const total = options.reduce((sum, option) => sum + option.weight, 0);
  let roll = random() * total;
  const chosen = options.find((option) => (roll -= option.weight) < 0) ?? options[options.length - 1];
  const x = Math.round(chosen.stand.minX + random() * (chosen.stand.maxX - chosen.stand.minX));
  return { index: chosen.index, x, y: chosen.stand.y };
}

/** Pausa agachado antes de pular, em ms (a animação em CSS usa o mesmo valor). */
export const CROUCH_MS = 160;

/** Tempo no ar, maior para pulos mais longos. */
export function leapDuration(dx: number, dy: number): number {
  return Math.round(clamp(420 + Math.hypot(dx, dy) * 0.55, 520, 1100));
}

/**
 * Posição no arco do pulo, `t` de 0 a 1. Uma parábola que passa pelos dois pontos
 * e sobe um pouco acima do mais alto, como um pulo de verdade. `y` é a altura acima do chão.
 */
export function leapPosition(
  from: { x: number; y: number },
  to: { x: number; y: number },
  t: number
): { x: number; y: number } {
  const p = clamp(t, 0, 1);
  const lift = 28 + Math.abs(to.y - from.y) * 0.12;
  const d = Math.max(from.y, to.y) + lift - from.y;
  const e = to.y - from.y;
  // y(t) = y0 + b·t − a·t², com y(1) = y1 e o pico em max(y0, y1) + lift.
  const a = (4 * d - 2 * e + Math.sqrt((4 * d - 2 * e) ** 2 - 4 * e * e)) / 2;
  const b = a + e;
  return { x: from.x + (to.x - from.x) * p, y: from.y + b * p - a * p * p };
}

/**
 * Caindo de `prevY` para `nextY` (alturas acima do chão), ele passa pela borda de cima de algum card?
 * Vale o card mais alto cruzado com o meio do sprite em cima dele. Devolve o índice ou `null`.
 */
export function landingPerch(
  perches: Perch[],
  x: number,
  prevY: number,
  nextY: number,
  viewport: Viewport,
  sprite: SpriteBox
): number | null {
  const center = x + sprite.width / 2;
  let best: number | null = null;
  let bestY = -Infinity;
  perches.forEach((perch, index) => {
    if (!isPerchUsable(perch, viewport, sprite)) return;
    const y = viewport.height - perch.top;
    if (prevY >= y && nextY <= y && center >= perch.left && center <= perch.right && y > bestY) {
      best = index;
      bestY = y;
    }
  });
  return best;
}

/* ---------- Lanche de estrela ---------- */

/** Estrela do fundo, em px a partir do canto de cima da janela. */
export interface StarPoint {
  x: number;
  y: number;
}

export interface SnackPlan {
  starIndex: number;
  /** Card de onde ele come (`null`: o chão). */
  perchIndex: number | null;
  /** Onde ele fica (canto esquerdo do sprite) e a altura acima do chão. */
  x: number;
  y: number;
}

/** Até onde ele alcança uma estrela, medido da cabeça dele (ele a puxa com uma bela inspirada). */
export const SNACK_REACH_PX = 260;
/** Comer do chão vale menos: a graça é subir no card mais perto da estrela. */
const FLOOR_PENALTY_PX = 120;

/**
 * Escolhe uma estrela visível e o lugar mais perto dela de onde ele a alcança: o topo de um card
 * abaixo dela, ou o chão. Estrelas atrás de um card, do cabeçalho ou da barra lateral não contam.
 */
export function planStarSnack(
  stars: StarPoint[],
  perches: Perch[],
  viewport: Viewport,
  sprite: SpriteBox,
  floor: { minX: number; maxX: number }
): SnackPlan | null {
  const inside = (star: StarPoint, perch: Perch) =>
    star.x >= perch.left && star.x <= perch.right && star.y >= perch.top && star.y <= perch.top + 400;

  const stands: Array<{ perchIndex: number | null; minX: number; maxX: number; y: number }> = [
    { perchIndex: null, minX: floor.minX, maxX: floor.maxX, y: 0 },
  ];
  perches.forEach((perch, perchIndex) => {
    if (isPerchUsable(perch, viewport, sprite)) stands.push({ perchIndex, ...perchStand(perch, viewport, sprite) });
  });

  let best: SnackPlan | null = null;
  let bestDistance = Infinity;
  for (const [starIndex, star] of stars.entries()) {
    if (star.y < viewport.headerBottom + 8 || star.x < floor.minX || star.x > floor.maxX + sprite.width) continue;
    // Atrás de um card ninguém vê a estrela.
    if (perches.some((perch) => inside(star, perch))) continue;

    for (const stand of stands) {
      const headY = viewport.height - stand.y - sprite.height;
      if (star.y > headY - 16) continue; // a estrela precisa estar acima da cabeça
      const x = clamp(Math.round(star.x - sprite.width / 2), stand.minX, stand.maxX);
      const reach = Math.hypot(x + sprite.width / 2 - star.x, headY - star.y);
      const distance = reach + (stand.perchIndex === null ? FLOOR_PENALTY_PX : 0);
      if (reach > SNACK_REACH_PX || distance >= bestDistance) continue;
      best = { starIndex, perchIndex: stand.perchIndex, x, y: stand.y };
      bestDistance = distance;
    }
  }
  return best;
}
