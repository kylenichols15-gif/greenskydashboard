import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { checkPassword, isValidSession, safeNext, sessionCookie } from './auth'

const NOW = Date.UTC(2026, 11, 22)
const DAY = 86_400_000

beforeEach(() => {
  vi.stubEnv('DASHBOARD_PASSWORD', 'test-dash')
  vi.stubEnv('ADMIN_PASSWORD', 'test-admin')
})
afterEach(() => vi.unstubAllEnvs())

describe('sessions', () => {
  it('accepts its own cookie until it expires', () => {
    const { value } = sessionCookie('dashboard', NOW)
    expect(isValidSession('dashboard', value, NOW)).toBe(true)
    expect(isValidSession('dashboard', value, NOW + 6 * DAY)).toBe(true)
    expect(isValidSession('dashboard', value, NOW + 8 * DAY)).toBe(false)
  })

  it('rejects forged, tampered and missing cookies', () => {
    const [exp, sig] = sessionCookie('dashboard', NOW).value.split('.')
    for (const t of [undefined, '', 'authenticated', 'test-dash', `${exp}.`, `${Number(exp) + 999}.${sig}`, `${exp}.${sig}x`]) {
      expect(isValidSession('dashboard', t, NOW)).toBe(false)
    }
  })

  it('does not accept a dashboard cookie as admin, even with the same password', () => {
    vi.stubEnv('ADMIN_PASSWORD', 'test-dash')
    expect(isValidSession('admin', sessionCookie('dashboard', NOW).value, NOW)).toBe(false)
  })

  it('signs everyone out when the password changes', () => {
    const { value } = sessionCookie('dashboard', NOW)
    vi.stubEnv('DASHBOARD_PASSWORD', 'rotated')
    expect(isValidSession('dashboard', value, NOW)).toBe(false)
  })
})

describe('passwords', () => {
  it('fails closed when the env var is missing or empty', () => {
    const { value } = sessionCookie('admin', NOW)
    vi.stubEnv('ADMIN_PASSWORD', '')
    for (const p of ['', undefined, null, 'undefined', 'test-admin']) expect(checkPassword('admin', p)).toBe(false)
    expect(isValidSession('admin', value, NOW)).toBe(false)
    expect(() => sessionCookie('admin', NOW)).toThrow()
  })

  it('checks the right password', () => {
    expect(checkPassword('dashboard', 'test-dash')).toBe(true)
    expect(checkPassword('dashboard', 'test-admin')).toBe(false)
  })
})

describe('safeNext', () => {
  it('only allows same-site paths', () => {
    expect(safeNext('/ytd?month=nov')).toBe('/ytd?month=nov')
    for (const n of ['//evil.com', '/\\evil.com', 'https://evil.com', 'javascript:alert(1)', '', null]) expect(safeNext(n)).toBe('/')
  })
})
