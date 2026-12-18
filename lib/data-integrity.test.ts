/**
 * Data-integrity audit — runs as part of `npm test` and `npm run audit`.
 *
 * Catches the kind of silent pipeline breakage that a dashboard can't survive:
 * a location dropped from the feed, a goal that doesn't match the roster, org
 * totals that no longer tie to the sum of locations, NaN/placeholder values, or
 * a stale period block. These are hard invariants of the generated lib/data.ts;
 * if the daily pipeline ever violates one, this fails loudly instead of shipping
 * wrong numbers to the dashboard.
 */
import { describe, it, expect } from 'vitest'
import {
  LOCATIONS,
  MONTHLY_GOALS,
  PERIOD_INFO,
  DEMO_DATA,
} from './data'

// The canonical 8-location roster. Iron Bridge is a management entity and is
// never a clinical location, so it must never appear here.
const EXPECTED_CODES = ['LKW', 'LT', 'HNR', 'HNS', 'HNK', 'PB', 'PR', 'OSB'] as const
const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0)

describe('roster integrity', () => {
  it('reporting locations are exactly the expected 8 (no Iron Bridge, none missing)', () => {
    const codes = DEMO_DATA.locations.map((l) => l.code).sort()
    expect(codes).toEqual([...EXPECTED_CODES].sort())
  })

  it('location registry matches the reporting roster', () => {
    const codes = LOCATIONS.map((l) => l.code).sort()
    expect(codes).toEqual([...EXPECTED_CODES].sort())
  })

  it('every location has a positive monthly collection goal, with no orphan goals', () => {
    expect(Object.keys(MONTHLY_GOALS).sort()).toEqual([...EXPECTED_CODES].sort())
    for (const code of EXPECTED_CODES) {
      expect(MONTHLY_GOALS[code], `goal for ${code}`).toBeGreaterThan(0)
    }
  })
})

describe('org totals tie out to the sum of locations', () => {
  it('org production equals the sum of location production', () => {
    expect(DEMO_DATA.org.production).toBe(sum(DEMO_DATA.locations.map((l) => l.production)))
  })

  it('org collections equals the sum of location collections', () => {
    expect(DEMO_DATA.org.collections).toBe(sum(DEMO_DATA.locations.map((l) => l.collections)))
  })

  it('org collection goal equals the sum of monthly goals', () => {
    expect(DEMO_DATA.org.collectionsGoal).toBe(sum(Object.values(MONTHLY_GOALS)))
  })
})

describe('no fabricated or broken numbers', () => {
  const numericFields = [
    'production',
    'collections',
    'collectionRate',
    'newPatients',
    'activePatients',
    'recareRate',
    'phoneAnswerRate',
  ] as const

  for (const loc of DEMO_DATA.locations) {
    it(`${loc.code}: core metrics are finite and non-negative`, () => {
      for (const f of numericFields) {
        const v = (loc as Record<string, unknown>)[f] as number
        expect(Number.isFinite(v), `${loc.code}.${f} = ${v}`).toBe(true)
        expect(v, `${loc.code}.${f}`).toBeGreaterThanOrEqual(0)
      }
    })
  }
})

describe('AR reconciliation', () => {
  it('AR locations cover the full roster', () => {
    const codes = DEMO_DATA.ar.locations.map((l) => l.code).sort()
    expect(codes).toEqual([...EXPECTED_CODES].sort())
  })

  it('each location AR aging buckets reconcile to insurance + patient AR', () => {
    for (const l of DEMO_DATA.ar.locations) {
      const buckets = l.d0_30 + l.d31_60 + l.d61_90 + l.d90plus
      const split = l.insuranceAR + l.patientAR
      // ±$2 for per-field rounding in the source export.
      expect(Math.abs(buckets - split), `${l.code}: buckets ${buckets} vs split ${split}`).toBeLessThanOrEqual(2)
    }
  })
})

describe('period block is sane', () => {
  it('days complete never exceed the month, and remaining is consistent', () => {
    expect(PERIOD_INFO.daysComplete).toBeGreaterThan(0)
    expect(PERIOD_INFO.daysComplete).toBeLessThanOrEqual(PERIOD_INFO.totalBizDays)
    expect(PERIOD_INFO.daysRemaining).toBe(PERIOD_INFO.totalBizDays - PERIOD_INFO.daysComplete)
  })

  it('has a non-empty data-as-of date', () => {
    expect(PERIOD_INFO.dataAsOf.trim().length).toBeGreaterThan(0)
  })
})
