import type { RankId } from "../../domain/ranks";
import type { SceneFactory } from "../canvas-kit";
import { createAsteroideScene } from "./asteroide";
import { createEstrelaScene } from "./estrela";
import { createGiganteScene } from "./gigante";
import { createLuaScene } from "./lua";
import { createPlanetaScene } from "./planeta";
import { createPoeiraScene } from "./poeira";
import { createQuasarScene } from "./quasar";
import { createSupernovaScene } from "./supernova";

/** Uma cena de ascensão por classe. */
export const RANK_SCENES: Record<RankId, SceneFactory> = {
  poeira: createPoeiraScene,
  asteroide: createAsteroideScene,
  lua: createLuaScene,
  planeta: createPlanetaScene,
  estrela: createEstrelaScene,
  gigante: createGiganteScene,
  supernova: createSupernovaScene,
  quasar: createQuasarScene,
};
