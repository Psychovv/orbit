/**
 * Ponte entre as estrelas do fundo (CosmicBackground, num canvas) e quem quer brincar com elas,
 * como o Clawd, que come uma e depois devolve. Posições em px a partir do canto de cima da janela.
 */

export interface BackgroundStar {
  id: number;
  x: number;
  y: number;
  size: number;
  color: string;
}

interface StarFieldProvider {
  list: () => BackgroundStar[];
  setHidden: (id: number, hidden: boolean) => void;
}

let provider: StarFieldProvider | null = null;

/** O fundo se registra ao montar; devolve a função que desfaz o registro. */
export function provideStarField(next: StarFieldProvider): () => void {
  provider = next;
  return () => {
    if (provider === next) provider = null;
  };
}

/** Estrelas visíveis agora (vazio se o fundo não estiver na tela). */
export function listBackgroundStars(): BackgroundStar[] {
  return provider?.list() ?? [];
}

/** Esconde ou mostra uma estrela. Sem efeito se ela não existir mais (a janela mudou de tamanho). */
export function setBackgroundStarHidden(id: number, hidden: boolean): void {
  provider?.setHidden(id, hidden);
}
