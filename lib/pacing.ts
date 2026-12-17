// Month-to-date pacing helper.
//
// Chris (CEO) asked: show what % of the month has gone by *in calendar days* so it can be
// compared against the % of goal actually hit — telling at a glance whether we're ahead of pace.
//
// Design decisions (see PR):
//  - CALENDAR days are primary (what Chris asked for). Business-day elapsed is returned too but is
//    secondary text only; it does NOT replace the existing business-day pace tick/colors elsewhere.
//  - Elapsed days are based on the LAST DATE THE DATA COVERS (PERIOD_INFO.dataAsOf), never today's
//    date — the nightly Dentrix pull means today's numbers aren't in yet, so using today would make
//    us look behind every morning.
//  - America/New_York is the office time zone; month length is derived from the period's month/year.
//  - Purely additive: this changes no existing goal math, numbers, or status colors.

export type PaceStatus = 'ahead' | 'slightly_behind' | 'behind'

export interface PacingInput {
  /** Period label, e.g. "December 2026" — supplies month + year. */
  label: string
  /** Last date the data covers, e.g. "Dec 16" or "December 16" or "Jul 31". Day-of-month is parsed from it. */
  dataAsOf: string
  /** MTD actual for the metric (collections or production). */
  actual: number
  /** Monthly goal for the metric. <= 0 or missing → pacing hidden for this metric. */
  goal: number
  /** Business days elapsed through the data date (PERIOD_INFO.daysComplete). Optional. */
  daysComplete?: number
  /** Business days in the month (PERIOD_INFO.totalBizDays). Optional. */
  totalBizDays?: number
}

export interface Pacing {
  /** Calendar day-of-month the data runs through (1–31), or null if unparseable. */
  dayOfMonth: number | null
  /** Calendar days in the period's month. */
  daysInMonth: number
  /** dayOfMonth / daysInMonth * 100, or null if the data date can't be parsed. */
  monthElapsedPct: number | null
  /** Business-day elapsed % (secondary). Null if business-day inputs are absent. */
  businessElapsedPct: number | null
  businessDaysElapsed: number | null
  businessDaysInMonth: number | null
  /** actual / goal * 100, or null if the goal is missing/0 (metric should hide pacing). */
  goalPct: number | null
  /** goalPct − monthElapsedPct, in percentage points. Null if either side is null. */
  paceDelta: number | null
  /** ahead | slightly_behind | behind, or null when it can't be computed. */
  status: PaceStatus | null
  /** Straight-line month-end projection: actual / (monthElapsedPct/100). Null when not computable. */
  projected: number | null
  /** projected / goal * 100. Null when not computable. */
  projectedPct: number | null
  /** False when the goal is missing/0 — callers should hide pacing for the metric entirely. */
  hasPacing: boolean
  /** Passthrough of the data-through label for display, e.g. "Dec 16". */
  dataAsOf: string
}

const MONTHS: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
}

/** Parse a month index (0–11) from a label like "December 2026" or "Dec". Null if not found. */
export function parseMonthIndex(label: string): number | null {
  const m = label.trim().slice(0, 3).toLowerCase()
  return m in MONTHS ? MONTHS[m] : null
}

/** Parse a 4-digit year from a label like "December 2026". Falls back to the current NY year. */
export function parseYear(label: string): number {
  const m = label.match(/\b(20\d{2})\b/)
  if (m) return parseInt(m[1], 10)
  // Fallback: current year in America/New_York.
  const ny = new Date().toLocaleString('en-US', { timeZone: 'America/New_York', year: 'numeric' })
  return parseInt(ny, 10)
}

/** Days in a given month (0-indexed) of a year, accounting for leap Februaries. */
export function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate()
}

/** Pull the day-of-month integer out of a dataAsOf string ("Dec 16" → 16). Null if absent. */
export function parseDayOfMonth(dataAsOf: string): number | null {
  const m = dataAsOf.match(/\d{1,2}/)
  if (!m) return null
  const d = parseInt(m[0], 10)
  return d >= 1 && d <= 31 ? d : null
}

function classify(paceDelta: number): PaceStatus {
  if (paceDelta >= 0) return 'ahead'
  if (paceDelta >= -10) return 'slightly_behind'
  return 'behind'
}

export function computePacing(input: PacingInput): Pacing {
  const { label, dataAsOf, actual, goal, daysComplete, totalBizDays } = input

  const monthIndex = parseMonthIndex(label)
  const year = parseYear(label)
  const dim = monthIndex === null ? 31 : daysInMonth(year, monthIndex)

  const rawDay = parseDayOfMonth(dataAsOf)
  const dayOfMonth = rawDay === null ? null : Math.min(rawDay, dim) // clamp to month length
  const monthElapsedPct =
    dayOfMonth === null ? null : (dayOfMonth / dim) * 100

  // Business-day elapsed (secondary text only).
  const hasBiz =
    typeof daysComplete === 'number' &&
    typeof totalBizDays === 'number' &&
    totalBizDays > 0
  const businessElapsedPct = hasBiz ? (daysComplete! / totalBizDays!) * 100 : null

  // Goal math — hide pacing entirely when the goal is missing or 0.
  const hasPacing = typeof goal === 'number' && goal > 0
  const goalPct = hasPacing ? (actual / goal) * 100 : null

  const paceDelta =
    goalPct !== null && monthElapsedPct !== null ? goalPct - monthElapsedPct : null
  const status = paceDelta === null ? null : classify(paceDelta)

  // Straight-line projection — only when we have a positive elapsed fraction (avoids /0 on an
  // unparseable or zero-elapsed date).
  const canProject =
    monthElapsedPct !== null && monthElapsedPct > 0 && Number.isFinite(actual)
  const projected = canProject ? actual / (monthElapsedPct! / 100) : null
  const projectedPct =
    projected !== null && hasPacing ? (projected / goal) * 100 : null

  return {
    dayOfMonth,
    daysInMonth: dim,
    monthElapsedPct,
    businessElapsedPct,
    businessDaysElapsed: hasBiz ? daysComplete! : null,
    businessDaysInMonth: hasBiz ? totalBizDays! : null,
    goalPct,
    paceDelta,
    status,
    projected,
    projectedPct,
    hasPacing,
    dataAsOf,
  }
}

/** Status → one of the dashboard's existing green/amber/red tokens. */
export function paceStatusColor(status: PaceStatus | null): 'green' | 'amber' | 'red' | 'slate' {
  switch (status) {
    case 'ahead': return 'green'
    case 'slightly_behind': return 'amber'
    case 'behind': return 'red'
    default: return 'slate'
  }
}

/** "+4 pts ahead" / "−8 pts behind" / "on pace". Null delta → "—". */
export function paceDeltaLabel(paceDelta: number | null): string {
  if (paceDelta === null) return '—'
  const r = Math.round(paceDelta)
  if (r === 0) return 'on pace'
  if (r > 0) return `+${r} pts ahead`
  return `${r} pts behind` // r already negative; uses an ASCII hyphen-minus
}
