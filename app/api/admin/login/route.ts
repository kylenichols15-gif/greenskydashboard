import { NextRequest, NextResponse } from 'next/server'
import { checkPassword, sessionCookie } from '@/lib/auth'

export async function POST(req: NextRequest) {
  const { password } = await req.json()
  if (!checkPassword('admin', password)) {
    return NextResponse.json({ error: 'Invalid password' }, { status: 401 })
  }
  const res = NextResponse.json({ ok: true })
  res.cookies.set(sessionCookie('admin'))
  return res
}
