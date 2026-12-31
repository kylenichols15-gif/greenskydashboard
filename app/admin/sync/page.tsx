import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { COOKIE, isValidSession } from '@/lib/auth'
import SyncClient from './SyncClient'

export default async function SyncPage() {
  const cookieStore = await cookies()
  const syncKey = process.env.ADMIN_PASSWORD
  if (!syncKey || !isValidSession('admin', cookieStore.get(COOKIE.admin)?.value)) redirect('/admin')

  return <SyncClient syncKey={syncKey} />
}
