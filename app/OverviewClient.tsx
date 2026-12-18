'use client'

import { BENCHMARKS, MONTHLY_GOALS } from '@/lib/data'
import { useMonth } from '@/lib/contexts/MonthContext'
import { formatCurrency, formatPct, getStatusHigh, getStatusLow, pctToGoal } from '@/lib/utils'
import PacingBar from '@/components/PacingBar'
import AttentionStrip from '@/components/AttentionStrip'
import { computePacing, paceStatusColor } from '@/lib/pacing'
import type { DashboardData, PeriodData } from '@/lib/types'

type StatusColor = 'green' | 'amber' | 'red'

const FILL_COLOR: Record<StatusColor, string> = {
  green: '#10B981',
  amber: '#F59E0B',
  red:   '#EF4444',
}

const STATUS_PILL: Record<StatusColor, string> = {
  green: 'bg-green-100 text-green-700',
  amber: 'bg-amber-100 text-amber-700',
  red:   'bg-red-100 text-red-700',
}

const STATUS_VALUE: Record<StatusColor, string> = {
  green: 'text-green-600',
  amber: 'text-amber-600',
  red:   'text-red-500',
}

// ── Pace tokens (4-state, incl. slate for "no goal") for location cards ───────
type PaceToken = StatusColor | 'slate'

const PACE_FILL: Record<PaceToken, string> = {
  green: '#10B981',
  amber: '#F59E0B',
  red:   '#EF4444',
  slate: '#94a3b8',
}
const PACE_PILL: Record<PaceToken, string> = {
  green: 'bg-green-100 text-green-700',
  amber: 'bg-amber-100 text-amber-700',
  red:   'bg-red-100 text-red-700',
  slate: 'bg-slate-100 text-slate-600',
}
const PACE_VALUE: Record<PaceToken, string> = {
  green: 'text-green-600',
  amber: 'text-amber-600',
  red:   'text-red-500',
  slate: 'text-[#334155]',
}
const PACE_BORDER_T: Record<PaceToken, string> = {
  green: 'border-t-green-500',
  amber: 'border-t-amber-500',
  red:   'border-t-red-500',
  slate: 'border-t-slate-300',
}

// Thin progress bar with a vertical tick at month-elapsed % (matches the top PacingBar).
function PaceMiniBar({ fillPct, elapsedPct, color }: { fillPct: number; elapsedPct: number | null; color: string }) {
  const fillWidth  = Math.min(Math.max(fillPct, 0), 100)
  const markerLeft = elapsedPct === null ? null : Math.min(Math.max(elapsedPct, 0), 99)
  return (
    <div className="relative h-3 bg-[#f1f5fb] rounded-full overflow-hidden">
      <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${fillWidth}%`, backgroundColor: color }} />
      {markerLeft !== null && (
        <div
          className="absolute inset-y-0"
          style={{
            left: `${markerLeft}%`, width: 2, transform: 'translateX(-50%)',
            backgroundColor: fillWidth >= markerLeft ? 'rgba(255,255,255,0.85)' : '#64748b',
            boxShadow: '0 0 2px rgba(0,0,0,0.25)', zIndex: 10, borderRadius: 1,
          }}
        />
      )}
    </div>
  )
}

// ── Stat bar (phone / supplies) — target line, no pace ───────────────────────
function StatBar({
  pct,
  status,
  targetPct,
  scaleMax = 100,
  invert = false,
}: {
  pct:       number
  status:    StatusColor
  targetPct: number
  scaleMax?: number
  invert?:   boolean          // lower = better (supplies)
}) {
  const fillWidth   = Math.min((pct / scaleMax) * 100, 100)
  const targetLeft  = Math.min((targetPct / scaleMax) * 100, 99)
  const markerColor = !invert
    ? (fillWidth >= targetLeft ? 'rgba(255,255,255,0.8)' : '#94a3b8')
    : (fillWidth <= targetLeft ? 'rgba(255,255,255,0.8)' : '#94a3b8')

  return (
    <div className="relative" style={{ paddingTop: 20 }}>
      <div
        className="absolute top-0 flex flex-col items-center"
        style={{ left: `${targetLeft}%`, transform: 'translateX(-50%)' }}
      >
        <span className="text-[9px] font-bold uppercase tracking-wide text-[#94a3b8] leading-none whitespace-nowrap">
          target
        </span>
        <div style={{ width: 0, height: 0, marginTop: 2, borderLeft: '3.5px solid transparent', borderRight: '3.5px solid transparent', borderTop: '4px solid #94a3b8' }} />
      </div>

      <div className="relative h-10 bg-[#f1f5fb] rounded-xl overflow-hidden">
        <div
          className="absolute inset-y-0 left-0 rounded-xl"
          style={{ width: `${fillWidth}%`, backgroundColor: FILL_COLOR[status] }}
        />
        <div
          className="absolute inset-y-0"
          style={{ left: `${targetLeft}%`, width: 2.5, transform: 'translateX(-50%)', backgroundColor: markerColor, zIndex: 10 }}
        />
        <div className="absolute inset-0 flex items-center px-4">
          <span className={`text-sm font-black drop-shadow-sm ${fillWidth > 18 ? 'text-white' : 'text-[#64748b]'}`}>
            {pct}%
          </span>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────

export default function OverviewClient({
  currentData,
  currentPeriod,
}: {
  currentData:   DashboardData
  currentPeriod: PeriodData
}) {
  const { snapshot } = useMonth()
  const data   = snapshot?.data        ?? currentData
  const period = snapshot?.periodInfo  ?? currentPeriod

  const { org, locations } = data
  const { daysComplete, totalBizDays } = period

  // Org metrics (Production + Collections now live in the PacingBar above — not duplicated here)
  const collPct      = pctToGoal(org.collections, org.collectionsGoal)
  const orgPacing    = computePacing({ label: period.label, dataAsOf: period.dataAsOf, actual: org.collections, goal: org.collectionsGoal, daysComplete, totalBizDays })
  const monthElapsed = orgPacing.monthElapsedPct === null ? null : Math.round(orgPacing.monthElapsedPct)
  const phoneStatus  = getStatusHigh(org.phoneAnswerRate, BENCHMARKS.phone_answer_rate.target, BENCHMARKS.phone_answer_rate.flagBelow) as StatusColor
  const suppliesPct  = (org as { suppliesPct?: number }).suppliesPct ?? (locations.reduce((s, l) => s + l.suppliesPct, 0) / locations.length)
  const suppliesHasData = suppliesPct > 0   // 0 = not yet booked (e.g. current month pre-close) → show as no data
  const suppliesStatus = getStatusLow(suppliesPct, BENCHMARKS.supplies_pct.target, BENCHMARKS.supplies_pct.flagAbove) as StatusColor
  const recareStatus = getStatusHigh(org.hygieneRecare, BENCHMARKS.hygiene_recare.target, BENCHMARKS.hygiene_recare.flagBelow) as StatusColor
  const arOver90     = data.ar?.pcts?.d90plus ?? 0
  const arOver90Amt  = data.ar?.buckets?.d90plus ?? 0
  const arStatus: StatusColor = arOver90 >= 20 ? 'red' : arOver90 >= 15 ? 'amber' : 'green'

  // Sorted locations
  const sortedLocs = [...locations].sort((a, b) => {
    const ga = MONTHLY_GOALS[a.code] ?? 100000
    const gb = MONTHLY_GOALS[b.code] ?? 100000
    return pctToGoal(b.collections, gb) - pctToGoal(a.collections, ga)
  })

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-[#0f172a] text-2xl font-bold">GreenSky Overview</h1>
        <p className="text-[#64748b] text-sm mt-0.5">
          {snapshot
            ? <span className="text-amber-600 font-semibold">▸ {period.label} — Historical</span>
            : <>{data.period} · {period.daysRemaining} business {period.daysRemaining === 1 ? 'day' : 'days'} left</>
          }
        </p>
      </div>

      {/* ── MTD Pacing (calendar days elapsed vs % of goal) — above the fold ──── */}
      <PacingBar data={data} period={period} />

      {/* ── Needs Attention — ranked, auto-generated from DEO thresholds ──────── */}
      {!snapshot && <AttentionStrip data={data} period={period} />}

      {/* ── Operations (Production + Collections are in the PacingBar above) ───── */}
      <h2 className="text-[#64748b] text-xs font-semibold uppercase tracking-wider mb-3">Operations</h2>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">

        {/* Phone Answer Rate */}
        <div className="bg-white border border-[#d1dce9] rounded-xl p-4">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[#64748b] text-xs font-semibold uppercase tracking-wider">Phone Answer</span>
            <span className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${STATUS_PILL[phoneStatus]}`}>
              {phoneStatus === 'green' ? 'On Track' : phoneStatus === 'amber' ? 'Watch' : 'Critical'}
            </span>
          </div>
          <div className={`text-3xl font-black mb-0.5 ${STATUS_VALUE[phoneStatus]}`}>{formatPct(org.phoneAnswerRate)}</div>
          <div className="text-[#94a3b8] text-xs mb-1">Target: ≥{BENCHMARKS.phone_answer_rate.target}%</div>
          <StatBar
            pct={Math.round(org.phoneAnswerRate)}
            status={phoneStatus}
            targetPct={BENCHMARKS.phone_answer_rate.target}
          />
        </div>

        {/* Hygiene Recare */}
        <div className="bg-white border border-[#d1dce9] rounded-xl p-4">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[#64748b] text-xs font-semibold uppercase tracking-wider">Hygiene Recare</span>
            <span className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${STATUS_PILL[recareStatus]}`}>
              {recareStatus === 'green' ? 'On Track' : recareStatus === 'amber' ? 'Watch' : 'Critical'}
            </span>
          </div>
          <div className={`text-3xl font-black mb-0.5 ${STATUS_VALUE[recareStatus]}`}>{org.hygieneRecare}%</div>
          <div className="text-[#94a3b8] text-xs mb-1">Target: ≥{BENCHMARKS.hygiene_recare.target}%</div>
          <StatBar
            pct={Math.round(org.hygieneRecare)}
            status={recareStatus}
            targetPct={BENCHMARKS.hygiene_recare.target}
          />
        </div>

        {/* AR over 90 days */}
        <div className="bg-white border border-[#d1dce9] rounded-xl p-4">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[#64748b] text-xs font-semibold uppercase tracking-wider">AR &gt; 90 Days</span>
            <span className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${STATUS_PILL[arStatus]}`}>
              {arStatus === 'green' ? 'On Track' : arStatus === 'amber' ? 'Watch' : 'Critical'}
            </span>
          </div>
          <div className={`text-3xl font-black mb-0.5 ${STATUS_VALUE[arStatus]}`}>{arOver90.toFixed(0)}%</div>
          <div className="text-[#94a3b8] text-xs mb-1">{formatCurrency(arOver90Amt, true)} · target ≤15%</div>
          <StatBar
            pct={parseFloat(arOver90.toFixed(1))}
            status={arStatus}
            targetPct={15}
            scaleMax={40}
            invert
          />
        </div>

        {/* Supplies % */}
        <div className="bg-white border border-[#d1dce9] rounded-xl p-4">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[#64748b] text-xs font-semibold uppercase tracking-wider">Supplies %</span>
            {suppliesHasData && (
              <span className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${STATUS_PILL[suppliesStatus]}`}>
                {suppliesStatus === 'green' ? 'On Track' : suppliesStatus === 'amber' ? 'Watch' : 'Critical'}
              </span>
            )}
          </div>
          {suppliesHasData ? (
            <>
              <div className={`text-3xl font-black mb-0.5 ${STATUS_VALUE[suppliesStatus]}`}>{suppliesPct.toFixed(1)}%</div>
              <div className="text-[#94a3b8] text-xs mb-1">Target: ≤5.5% of collections</div>
              <StatBar
                pct={parseFloat(suppliesPct.toFixed(1))}
                status={suppliesStatus}
                targetPct={5.5}
                scaleMax={10}
                invert
              />
            </>
          ) : (
            <>
              <div className="text-3xl font-black mb-0.5 text-[#94a3b8]">—</div>
              <div className="text-[#94a3b8] text-xs mb-1">Not yet booked this month · target ≤5.5%</div>
            </>
          )}
        </div>
      </div>

      {/* ── Location Scorecard ───────────────────────────────────────────────── */}
      <h2 className="text-[#64748b] text-xs font-semibold uppercase tracking-wider mb-3">Location Scorecard</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
        {sortedLocs.map((loc) => {
          const goalDefined = loc.code in MONTHLY_GOALS
          const goal       = MONTHLY_GOALS[loc.code] ?? 100000
          const locPacing  = computePacing({ label: period.label, dataAsOf: period.dataAsOf, actual: loc.collections, goal, daysComplete, totalBizDays })
          const token      = (goalDefined ? paceStatusColor(locPacing.status) : 'slate') as PaceToken
          const goalPct    = locPacing.goalPct === null ? pctToGoal(loc.collections, goal) : Math.round(locPacing.goalPct)
          const elapsed    = locPacing.monthElapsedPct === null ? null : Math.round(locPacing.monthElapsedPct)
          const dpts       = locPacing.paceDelta === null ? null : Math.round(locPacing.paceDelta)
          const pillText   = !goalDefined || dpts === null ? null : dpts === 0 ? 'on pace' : `${dpts > 0 ? '+' : ''}${dpts} pts`

          return (
            <div
              key={loc.code}
              className={`bg-white border border-[#d1dce9] border-t-4 rounded-xl p-4 ${PACE_BORDER_T[token]}`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[#0f172a] font-bold text-sm">{loc.code}</span>
                {pillText && (
                  <span className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${PACE_PILL[token]}`}>
                    {pillText}
                  </span>
                )}
              </div>
              <div className={`text-xl font-black ${PACE_VALUE[token]}`}>{formatCurrency(loc.collections, true)}</div>
              <div className="text-[#94a3b8] text-xs mb-2">of {formatCurrency(goal, true)}</div>
              <PaceMiniBar fillPct={goalPct} elapsedPct={elapsed} color={PACE_FILL[token]} />
              <div className="flex items-center justify-between text-xs mt-1.5">
                <span className="font-semibold text-[#0f172a]">{goalPct}% <span className="text-[#94a3b8] font-normal">of goal</span></span>
                <span className="text-[#94a3b8]">{elapsed === null ? '—' : `${elapsed}%`} of month</span>
              </div>
            </div>
          )
        })}

        {/* Org Total */}
        <div className="bg-[#eff6ff] border border-[#2563eb]/25 border-t-4 border-t-[#2563eb] rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[#2563eb] font-bold text-sm">ORG TOTAL</span>
            <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
              All
            </span>
          </div>
          <div className="text-xl font-black text-[#2563eb]">{formatCurrency(org.collections, true)}</div>
          <div className="text-[#94a3b8] text-xs mb-2">of {formatCurrency(org.collectionsGoal, true)}</div>
          <PaceMiniBar fillPct={collPct} elapsedPct={monthElapsed} color="#2563eb" />
          <div className="flex items-center justify-between text-xs mt-1.5">
            <span className="font-semibold text-[#2563eb]">{collPct}% <span className="text-[#94a3b8] font-normal">of goal</span></span>
            <span className="text-[#94a3b8]">{monthElapsed === null ? '—' : `${monthElapsed}%`} of month</span>
          </div>
        </div>
      </div>
    </div>
  )
}
