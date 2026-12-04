import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { jwtVerify } from 'jose'
import { SESSION_AUDIENCE, getAuthSecret, isAuthRequired } from '@/config/auth-config'
import { NONCE_HEADER, buildPageCsp, createNonce } from '@/config/csp'

const COOKIE_NAME = 'orbit-session'

/** `/api/webhooks/pluggy` não usa sessão: autentica pelo cabeçalho secreto na própria rota. */
const PUBLIC_PATHS = ['/login', '/signup', '/api/auth', '/api/webhooks/pluggy', '/manifest.webmanifest', '/sw.js', '/offline.html']


function unauthorized(request: NextRequest, clearCookie = false) {
  const isApi = request.nextUrl.pathname.startsWith('/api/')
  if (isApi) {
    const response = NextResponse.json({ error: 'Não autorizado.' }, { status: 401 })
    if (clearCookie) response.cookies.delete(COOKIE_NAME)
    return response
  }

  const response = NextResponse.redirect(new URL('/login', request.url))
  if (clearCookie) response.cookies.delete(COOKIE_NAME)
  return response
}

/**
 * Segue para a rota. Páginas recebem uma CSP com nonce novo: o Next lê o nonce do cabeçalho
 * da requisição e o aplica nos próprios scripts. A API tem CSP fixa no `next.config.ts`.
 */
function proceed(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith('/api/')) return NextResponse.next()

  const nonce = createNonce()
  const csp = buildPageCsp(nonce)
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set(NONCE_HEADER, nonce)
  requestHeaders.set('Content-Security-Policy', csp)

  const response = NextResponse.next({ request: { headers: requestHeaders } })
  response.headers.set('Content-Security-Policy', csp)
  return response
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (!isAuthRequired()) {
    return proceed(request)
  }
  
  // Allow public paths
  if (PUBLIC_PATHS.some(p => pathname.startsWith(p))) {
    return proceed(request)
  }
  
  // Check session cookie
  const token = request.cookies.get(COOKIE_NAME)?.value
  if (!token) {
    return unauthorized(request)
  }
  
  try {
    const { payload } = await jwtVerify(token, getAuthSecret(), { audience: SESSION_AUDIENCE })
    if (typeof payload.sub !== 'string' || !payload.sub) return unauthorized(request, true)
    return proceed(request)
  } catch {
    return unauthorized(request, true)
  }
}

export const config = {
  matcher: [
    // Match all paths except static files and images
    '/((?!_next/static|_next/image|favicon.ico|icon.svg|manifest.webmanifest|sw.js|offline.html|.*\\.png$).*)',
  ],
}
