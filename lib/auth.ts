import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

// Login gate. Two scopes, each keyed by its own password env var:
//   dashboard → DASHBOARD_PASSWORD (every page, API route and JS chunk; enforced in proxy.ts)
//   admin     → ADMIN_PASSWORD     (/api/admin/*, /admin/sync, and the sync key)
// There are NO fallback passwords: if the env var is missing, nobody gets in.
//
// Cookie value = "<expiry>.<hmac>", signed with the password, so it can't be forged without knowing
// it, and changing the password in Vercel signs everyone out.

type Scope = 'dashboard' | 'admin'

export const COOKIE: Record<Scope, string> = { dashboard: 'gs_auth', admin: 'admin_token' }
const MAX_AGE = 60 * 60 * 24 * 7 // 7 days

function secret(scope: Scope): string | undefined {
  return (scope === 'admin' ? process.env.ADMIN_PASSWORD : process.env.DASHBOARD_PASSWORD) || undefined
}

function safeEqual(a: string, b: string): boolean {
  const h = (s: string) => createHash('sha256').update(s).digest()
  return timingSafeEqual(h(a), h(b))
}

function sign(scope: Scope, expires: number, key: string): string {
  return createHmac('sha256', key).update(`${scope}:${expires}`).digest('base64url')
}

export function isConfigured(scope: Scope): boolean {
  return secret(scope) !== undefined
}

export function checkPassword(scope: Scope, input: unknown): boolean {
  const key = secret(scope)
  return key !== undefined && typeof input === 'string' && safeEqual(input, key)
}

/** Cookie to set after a successful password check. */
export function sessionCookie(scope: Scope, now = Date.now()) {
  const key = secret(scope)
  if (!key) throw new Error(`No password configured for ${scope}`)
  const expires = Math.floor(now / 1000) + MAX_AGE
  return {
    name: COOKIE[scope],
    value: `${expires}.${sign(scope, expires, key)}`,
    maxAge: MAX_AGE,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
  }
}

export function isValidSession(scope: Scope, token: string | undefined, now = Date.now()): boolean {
  const key = secret(scope)
  const m = token?.match(/^(\d{1,12})\.([\w-]+)$/)
  if (!key || !m) return false
  const expires = Number(m[1])
  return expires > now / 1000 && safeEqual(m[2], sign(scope, expires, key))
}

/** Only same-site paths are allowed as a post-login destination. */
export function safeNext(next: unknown): string {
  if (typeof next !== 'string' || !next.startsWith('/')) return '/'
  const base = 'http://internal.invalid'
  try {
    const u = new URL(next, base)
    return u.origin === base ? u.pathname + u.search : '/'
  } catch {
    return '/'
  }
}
