import { NextRequest, NextResponse } from 'next/server'
import { COOKIE, isValidSession } from '@/lib/auth'

// Default-deny: everything needs a signed dashboard cookie except the paths below.
//
// Do NOT add a `matcher` that skips /_next/static. The dashboard numbers are compiled into the JS
// chunks, so an ungated chunk leaks provider production and bonuses even when the pages redirect.
const PUBLIC_PATHS = new Set([
  '/login',             // self-contained HTML, loads no app JS
  '/api/auth',          // checks DASHBOARD_PASSWORD
  '/api/sync/dentrix',  // cross-origin bookmarklet; checks its own x-sync-key
  '/favicon.ico',
])

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl
  if (PUBLIC_PATHS.has(pathname)) return NextResponse.next()
  if (isValidSession('dashboard', req.cookies.get(COOKIE.dashboard)?.value)) return NextResponse.next()

  const headers = { 'Cache-Control': 'no-store' }
  if (pathname.startsWith('/api/') || pathname.startsWith('/_next/')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers })
  }
  const url = new URL('/login', req.url)
  if (pathname !== '/') url.searchParams.set('next', pathname + search)
  return NextResponse.redirect(url, { status: 307, headers })
}
