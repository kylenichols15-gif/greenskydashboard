import { NextRequest, NextResponse } from 'next/server'
import { checkPassword, safeNext, sessionCookie } from '@/lib/auth'

// Target of the plain HTML form on /login.
export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null)
  const next = safeNext(form?.get('next'))

  if (!checkPassword('dashboard', form?.get('password'))) {
    const url = new URL('/login', req.url)
    url.searchParams.set('error', '1')
    if (next !== '/') url.searchParams.set('next', next)
    return NextResponse.redirect(url, 303)
  }

  const res = NextResponse.redirect(new URL(next, req.url), 303)
  res.cookies.set(sessionCookie('dashboard'))
  return res
}
