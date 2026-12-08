import { JOURNEY_STORAGE_KEYS } from "@/features/journey/data/journey.keys";
import { PROFILE_STORAGE_KEYS } from "@/features/profile/data/profile.local";
import { removeKeys } from "./local-store";
import { peekBrowserQueryClient } from "./query-client";

export const LOGIN_PATH = "/login";

/** No modo nuvem o localStorage é só cache; no modo local ele é o próprio banco e não pode ser apagado. */
function isCloudMode(): boolean {
  return process.env.NEXT_PUBLIC_DATA_SOURCE === "http";
}

/**
 * Apaga do navegador os dados da conta: o cache do React Query (tarefas, finanças, hábitos, perfil)
 * e o perfil e as celebrações da Jornada guardados no localStorage. Sem isso, quem usar o mesmo navegador depois do logout
 * ainda vê os dados pelo botão Voltar ou ao entrar com outra conta.
 */
export function clearClientData(): void {
  peekBrowserQueryClient()?.clear();
  if (isCloudMode()) removeKeys(...Object.values(PROFILE_STORAGE_KEYS), ...Object.values(JOURNEY_STORAGE_KEYS));
}

let leaving = false;

/**
 * Limpa os dados e vai para o login com navegação completa (não client-side), para a página
 * anterior não continuar na memória da aba. `replace` tira a tela atual do histórico.
 */
export function leaveToLogin(): void {
  if (typeof window === "undefined" || leaving) return;
  leaving = true;
  clearClientData();
  window.location.replace(LOGIN_PATH);
}
