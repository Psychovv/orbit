import { timingSafeEqual } from "crypto";
import { OWNER_USER_ID } from "./db/schema";

/**
 * Várias contas (cadastro, contas de outras pessoas, Google para outros e-mails) só com
 * `AUTH_MULTI_USER=true`. Desligado (padrão), o Orbit é de uso pessoal: só o dono entra,
 * pelas variáveis `AUTH_EMAIL`/`AUTH_PASSWORD` ou pelo Google com o mesmo e-mail.
 */
export function isMultiUser(): boolean {
  return process.env.AUTH_MULTI_USER?.trim().toLowerCase() === "true";
}

/** Esse usuário pode ter sessão? No modo de uso pessoal, só o dono. */
export function canSignIn(userId: string): boolean {
  return userId === OWNER_USER_ID || isMultiUser();
}

export function inviteRequired(): boolean {
  return Boolean(process.env.SIGNUP_INVITE_CODE);
}

/** Com `SIGNUP_INVITE_CODE` definido, criar conta exige esse código. Sem ele, o cadastro é aberto. */
export function inviteCodeMatches(code: string): boolean {
  const expected = process.env.SIGNUP_INVITE_CODE;
  if (!expected) return true;
  const a = Buffer.from(code.trim());
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
