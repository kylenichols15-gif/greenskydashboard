import { NextRequest, NextResponse } from 'next/server'
import { COOKIE, isValidSession } from '@/lib/auth'
import { getData, getPeriodInfo } from '@/lib/getData'

function isAuthed(req: NextRequest) {
  return isValidSession('admin', req.cookies.get(COOKIE.admin)?.value)
}

export async function GET(req: NextRequest) {
  if (!isAuthed(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const [data, periodInfo] = await Promise.all([getData(), getPeriodInfo()])
  return NextResponse.json({ data, periodInfo })
}
