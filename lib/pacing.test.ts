import { describe, it, expect } from 'vitest'
import {
  computePacing,
  parseDayOfMonth,
  parseMonthIndex,
  daysInMonth,
  paceDeltaLabel,
  paceStatusColor,
} from './pacing'

describe('parsing helpers', () => {
  it('parses day-of-month from dataAsOf strings', () => {
    expect(parseDayOfMonth('Dec 16')).toBe(16)
    expect(parseDayOfMonth('December 16')).toBe(16)
    expect(parseDayOfMonth('Jul 31')).toBe(31)
    expect(parseDayOfMonth('Dec 1')).toBe(1)
    expect(parseDayOfMonth('no digits here')).toBeNull()
  })

  it('parses month index from a label', () => {
    expect(parseMonthIndex('December 2026')).toBe(11)
    expect(parseMonthIndex('February 2027')).toBe(1)
    expect(parseMonthIndex('Jul')).toBe(6)
    expect(parseMonthIndex('nonsense')).toBeNull()
  })

  it('knows days in month incl. leap February', () => {
    expect(daysInMonth(2026, 11)).toBe(31) // Dec 2026
    expect(daysInMonth(2027, 1)).toBe(28)  // Feb 2027 (non-leap)
    expect(daysInMonth(2028, 1)).toBe(29)  // Feb 2028 (leap)
  })
})

describe('computePacing — mid-month (Dec 16 2026, 12 of 20 office days)', () => {
  const p = computePacing({
    label: 'December 2026',
    dataAsOf: 'Dec 16',
    actual: 759_307,
    goal: 1_505_000,
    daysComplete: 12,
    totalBizDays: 20,
  })

  it('uses office days through the data date for month-elapsed', () => {
    expect(p.elapsedBasis).toBe('office')
    expect(p.monthElapsedPct).toBeCloseTo(60, 5) // 12 of 20 office days
    expect(p.businessDaysElapsed).toBe(12)
    expect(p.businessDaysInMonth).toBe(20)
  })

  it('keeps calendar-day elapsed for reference only', () => {
    expect(p.dayOfMonth).toBe(16)
    expect(p.daysInMonth).toBe(31)
    expect(p.calendarElapsedPct).toBeCloseTo((16 / 31) * 100, 5) // ≈ 51.6%
  })

  it('computes goalPct and paceDelta in points against office days', () => {
    expect(p.goalPct).toBeCloseTo((759_307 / 1_505_000) * 100, 5) // ≈ 50.5%
    expect(p.paceDelta).toBeCloseTo(p.goalPct! - 60, 5) // ≈ -9.5 pts
  })

  it('classifies a small negative delta as slightly_behind', () => {
    expect(p.paceDelta!).toBeLessThan(0)
    expect(p.paceDelta!).toBeGreaterThan(-10)
    expect(p.status).toBe('slightly_behind')
    expect(paceStatusColor(p.status)).toBe('amber')
  })

  it('projects month-end straight-line on office days', () => {
    expect(p.projected).toBeCloseTo(759_307 / 0.6, 2) // ≈ $1.27M
    expect(p.projectedPct).toBeCloseTo((p.projected! / 1_505_000) * 100, 5)
    expect(p.hasPacing).toBe(true)
  })
})

describe('computePacing — Chris\'s Dec 20 report (data thru Dec 18, 14 of 20 office days)', () => {
  const p = computePacing({
    label: 'December 2026',
    dataAsOf: 'Dec 18',
    actual: 70,
    goal: 100,
    daysComplete: 14,
    totalBizDays: 20,
  })

  it('shows 70% of the month elapsed, not 58% (18 of 31 calendar days)', () => {
    expect(p.monthElapsedPct).toBeCloseTo(70, 5)
    expect(Math.round(p.calendarElapsedPct!)).toBe(58)
    expect(p.paceDelta).toBeCloseTo(0, 5)
    expect(p.status).toBe('ahead')
  })

  it('last office day reads 100% even before the last calendar day', () => {
    const end = computePacing({ label: 'December 2026', dataAsOf: 'Dec 30', actual: 1, goal: 1, daysComplete: 20, totalBizDays: 20 })
    expect(end.monthElapsedPct).toBe(100)
  })
})

describe('computePacing — calendar fallback when office days are missing', () => {
  it('falls back to calendar days', () => {
    const p = computePacing({ label: 'December 2026', dataAsOf: 'Dec 16', actual: 50, goal: 100 })
    expect(p.elapsedBasis).toBe('calendar')
    expect(p.monthElapsedPct).toBeCloseTo((16 / 31) * 100, 5)
    expect(p.businessElapsedPct).toBeNull()
  })
})

describe('computePacing — status thresholds', () => {
  const base = { label: 'December 2026', dataAsOf: 'Dec 16', goal: 100 } // no office days → calendar fallback, elapsed ≈ 51.6%
  it('ahead when goalPct >= monthElapsedPct', () => {
    // actual 60 → goalPct 60 > 51.6
    expect(computePacing({ ...base, actual: 60 }).status).toBe('ahead')
  })
  it('ahead exactly on pace (delta 0)', () => {
    const elapsed = (16 / 31) * 100
    expect(computePacing({ ...base, actual: elapsed }).status).toBe('ahead')
    expect(computePacing({ ...base, actual: elapsed }).paceDelta).toBeCloseTo(0, 6)
  })
  it('slightly_behind within 10 pts', () => {
    // goalPct 45 → delta ≈ -6.6
    expect(computePacing({ ...base, actual: 45 }).status).toBe('slightly_behind')
  })
  it('behind when worse than -10 pts', () => {
    // goalPct 30 → delta ≈ -21.6
    expect(computePacing({ ...base, actual: 30 }).status).toBe('behind')
  })
})

describe('computePacing — edge cases', () => {
  it('day 1: no divide-by-zero, finite projection', () => {
    const p = computePacing({ label: 'December 2026', dataAsOf: 'Dec 1', actual: 50_000, goal: 1_505_000 })
    expect(p.dayOfMonth).toBe(1)
    expect(p.monthElapsedPct).toBeCloseTo((1 / 31) * 100, 5)
    expect(Number.isFinite(p.projected!)).toBe(true)
    expect(p.projected).toBeCloseTo(50_000 * 31, 2)
  })

  it('last day of a 31-day month projects to ~actual', () => {
    const p = computePacing({ label: 'December 2026', dataAsOf: 'Dec 31', actual: 1_480_000, goal: 1_505_000 })
    expect(p.monthElapsedPct).toBe(100)
    expect(p.projected).toBeCloseTo(1_480_000, 2)
  })

  it('28-day February handles month length', () => {
    const p = computePacing({ label: 'February 2027', dataAsOf: 'Feb 14', actual: 500_000, goal: 1_000_000 })
    expect(p.daysInMonth).toBe(28)
    expect(p.monthElapsedPct).toBeCloseTo((14 / 28) * 100, 5) // 50%
  })

  it('clamps a day beyond the month length (Feb 30 → 28)', () => {
    const p = computePacing({ label: 'February 2027', dataAsOf: 'Feb 30', actual: 1, goal: 100 })
    expect(p.dayOfMonth).toBe(28)
    expect(p.monthElapsedPct).toBe(100)
  })

  it('missing/zero goal → pacing hidden, no NaN', () => {
    const zero = computePacing({ label: 'December 2026', dataAsOf: 'Dec 16', actual: 759_307, goal: 0 })
    expect(zero.hasPacing).toBe(false)
    expect(zero.goalPct).toBeNull()
    expect(zero.paceDelta).toBeNull()
    expect(zero.status).toBeNull()
    expect(zero.projectedPct).toBeNull()
    // projection itself can still be computed (needs no goal), but % of goal is null
    expect(zero.projected).not.toBeNull()
  })

  it('unparseable data date → month-elapsed null, projection null, label "—"', () => {
    const p = computePacing({ label: 'December 2026', dataAsOf: '—', actual: 759_307, goal: 1_505_000 })
    expect(p.dayOfMonth).toBeNull()
    expect(p.monthElapsedPct).toBeNull()
    expect(p.paceDelta).toBeNull()
    expect(p.projected).toBeNull()
    expect(paceDeltaLabel(p.paceDelta)).toBe('—')
  })

  it('data date a day behind today still paces off the data date, not today', () => {
    // The helper never reads "today" — it only uses dataAsOf. Same input → same result regardless of now.
    const p = computePacing({ label: 'December 2026', dataAsOf: 'Dec 16', actual: 759_307, goal: 1_505_000 })
    expect(p.dayOfMonth).toBe(16) // not 17 (today), proving it bases on the data date
  })
})

describe('paceDeltaLabel', () => {
  it('formats ahead/behind/on-pace', () => {
    expect(paceDeltaLabel(4)).toBe('+4 pts ahead')
    expect(paceDeltaLabel(-8)).toBe('-8 pts behind')
    expect(paceDeltaLabel(0)).toBe('on pace')
    expect(paceDeltaLabel(null)).toBe('—')
  })
})
