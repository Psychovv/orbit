import 'server-only'
import { timingSafeEqual } from 'crypto'
import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import { OWNER_USER_ID } from './db/schema'
import { EmailTakenError, normalizeEmail, usersRepository } from './db/repositories/users.server'
import type { GoogleIdentity } from './google-oauth'
import { SESSION_AUDIENCE, getAuthSecret } from '@/config/auth-config'
import { sessionVersionsRepository } from './db/repositories/session-versions.server'
import { getDummyHash, verifyPassword } from './passwords'
import { canSignIn, isMultiUser } from './signup-policy'

const COOKIE_NAME = 'orbit-session'

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a)
  const right = Buffer.from(b)
  if (left.length !== right.length) {
    // Evita short-circuit óbvio mantendo trabalho constante na comparação.
    timingSafeEqual(left, left)
    return false
  }
  return timingSafeEqual(left, right)
}

/** Grava o cookie de sessão. `sub` do JWT é o id do usuário (`owner` para o dono). */
export async function createSession(userId: string) {
  const token = await new SignJWT({ sub: userId, sv: await sessionVersionsRepository.get(userId) })
    .setProtectedHeader({ alg: 'HS256' })
    .setAudience(SESSION_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(getAuthSecret())

  const cookieStore = await cookies()
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 30 * 24 * 60 * 60, // 30 days
    path: '/',
  })
}

/** Id do usuário da sessão atual, ou `null` sem sessão válida. */
export async function getSessionUserId(): Promise<string | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(COOKIE_NAME)?.value
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, getAuthSecret(), { audience: SESSION_AUDIENCE })
    if (typeof payload.sub !== 'string' || !payload.sub) return null
    // Uso pessoal: sessões antigas de outras contas deixam de valer.
    if (!canSignIn(payload.sub)) return null
    // Sessão revogada: a versão do token ficou para trás da versão atual do usuário.
    const current = await sessionVersionsRepository.get(payload.sub)
    return payload.sv === current ? payload.sub : null
  } catch {
    return null
  }
}

/** "Sair de todos os dispositivos": invalida as sessões do usuário e apaga o cookie daqui. */
export async function revokeAllSessions(userId: string) {
  await sessionVersionsRepository.bump(userId)
  await deleteSession()
}

export async function deleteSession() {
  const cookieStore = await cookies()
  cookieStore.delete(COOKIE_NAME)
}

/** Email do dono, que entra pelas variáveis de ambiente e não pode ser cadastrado de novo. */
export function isOwnerEmail(email: string): boolean {
  const ownerEmail = process.env.AUTH_EMAIL ?? ''
  return Boolean(ownerEmail) && safeEqual(normalizeEmail(email), normalizeEmail(ownerEmail))
}

/** Credenciais do dono (env) com comparação timing-safe. */
function validateOwnerCredentials(email: string, password: string): boolean {
  const expectedPassword = process.env.AUTH_PASSWORD ?? ''
  if (!expectedPassword) return false
  return isOwnerEmail(email) && safeEqual(password, expectedPassword)
}

/** Confere email/senha do dono (env) e depois dos usuários cadastrados. Retorna o id do usuário. */
export async function authenticate(email: string, password: string): Promise<string | null> {
  if (validateOwnerCredentials(email, password)) return OWNER_USER_ID
  if (isOwnerEmail(email)) return null
  if (!isMultiUser()) {
    // Mesmo custo de uma senha errada: a resposta não revela se o e-mail tem conta.
    await verifyPassword(password, await getDummyHash())
    return null
  }

  const user = await usersRepository.findByEmail(email)
  if (!user || !user.passwordHash) {
    await verifyPassword(password, await getDummyHash())
    return null
  }
  return (await verifyPassword(password, user.passwordHash)) ? user.id : null
}

export type GoogleSignInResult =
  | { userId: string; error?: undefined }
  | { userId?: undefined; error: 'signup_required' | 'account_conflict' | 'password_account' | 'owner_only' }

/**
 * Entra com uma identidade Google já validada (e-mail verificado pelo Google).
 * - E-mail do dono → dono.
 * - Conta já vinculada ao `sub` → essa conta.
 * - Conta com o mesmo e-mail e sem senha → vincula o Google a ela.
 * - Conta com o mesmo e-mail e com senha → recusa. O cadastro por senha não confirma o e-mail, então
 *   vincular abriria a conta de quem cadastrou o e-mail (talvez um atacante) para o dono real do Google.
 * - Senão cria a conta, se `allowCreate`.
 */
export async function signInWithGoogle(
  identity: GoogleIdentity,
  allowCreate: boolean
): Promise<GoogleSignInResult> {
  if (isOwnerEmail(identity.email)) return { userId: OWNER_USER_ID }
  if (!isMultiUser()) return { error: 'owner_only' }

  const linked = await usersRepository.findByGoogleSub(identity.sub)
  if (linked) return { userId: linked.id }

  const byEmail = await usersRepository.findByEmail(identity.email)
  if (byEmail) {
    if (byEmail.googleSub && byEmail.googleSub !== identity.sub) return { error: 'account_conflict' }
    if (byEmail.passwordHash) return { error: 'password_account' }
    await usersRepository.linkGoogle(byEmail.id, identity.sub)
    return { userId: byEmail.id }
  }

  if (!allowCreate) return { error: 'signup_required' }
  try {
    return { userId: (await usersRepository.create(identity.email, '', identity.sub)).id }
  } catch (error) {
    if (error instanceof EmailTakenError) return { error: 'account_conflict' }
    throw error
  }
}
