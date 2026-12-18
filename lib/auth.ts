const COOKIE_NAME = 'gs_auth'
const COOKIE_MAX_AGE = 60 * 60 * 24 // 24 hours

export function getAuthCookieOptions() {
  return {
    name: COOKIE_NAME,
    value: 'authenticated',
    maxAge: COOKIE_MAX_AGE,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
  }
}
