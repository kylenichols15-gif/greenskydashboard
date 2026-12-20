'use client'

import { computePacing, paceStatusColor, paceDeltaLabel, type Pacing } from '@/lib/pacing'
import { formatCurrency } from '@/lib/utils'
import type { DashboardData, PeriodData } from '@/lib/types'

type Token = 'green' | 'amber' | 'red' | 'slate'

const FILL: Record<Token, string> = {
  green: '#10B981',
  amber: '#F59E0B',
  red:   '#EF4444',
  slate: '#94a3b8',
}
const PILL: Record<Token, string> = {
  green: 'bg-green-100 text-green-700',
  amber: 'bg-amber-100 text-amber-700',
  red:   'bg-red-100 text-red-700',
  slate: 'bg-slate-100 text-slate-600',
}

function round(n: number | null): number | null {
  return n === null ? null : Math.round(n)
}

// One metric row: goal% fill with a vertical tick at month-elapsed%, a pace pill, and a projection.
function MetricRow({ title, actual, pacing }: { title: string; actual: number; pacing: Pacing }) {
  const token = paceStatusColor(pacing.status) as Token
  const goalPct = round(pacing.goalPct)
  const elapsed = round(pacing.monthElapsedPct)
  const fillWidth = Math.min(Math.max(goalPct ?? 0, 0), 100)
  const markerLeft = Math.min(Math.max(elapsed ?? 0, 0), 99)
  const markerColor = fillWidth >= markerLeft ? 'rgba(255,255,255,0.85)' : '#64748b'

  return (
    <div>
      {/* Label row — stacks on mobile, spreads on >=sm */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-1.5">
        <div className="flex items-center gap-2">
          <span className="text-[#0f172a] text-sm font-bold">{title}</span>
          <span
            className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${PILL[token]}`}
          >
            {paceDeltaLabel(pacing.paceDelta)}
          </span>
        </div>
        <div className="text-[#64748b] text-xs">
          {goalPct === null ? (
            <span className="text-[#94a3b8]">goal not set</span>
          ) : (
            <>
              <span className="font-semibold text-[#0f172a]">{goalPct}%</span> of goal
              <span className="text-[#cbd5e1]"> · </span>
              <span className="font-semibold">{elapsed === null ? '—' : `${elapsed}%`}</span> of month
            </>
          )}
        </div>
      </div>

      {/* Progress bar with month-elapsed tick */}
      <div className="relative" style={{ paddingTop: 2 }}>
        <div className="relative h-3 bg-[#f1f5fb] rounded-full overflow-hidden">
          <div
            className="absolute inset-y-0 left-0 rounded-full"
            style={{ width: `${fillWidth}%`, backgroundColor: FILL[token] }}
          />
          {elapsed !== null && (
            <div
              className="absolute inset-y-0"
              style={{
                left: `${markerLeft}%`,
                width: 2,
                transform: 'translateX(-50%)',
                backgroundColor: markerColor,
                boxShadow: '0 0 2px rgba(0,0,0,0.25)',
                zIndex: 10,
                borderRadius: 1,
              }}
            />
          )}
        </div>
      </div>

      {/* Projection line */}
      <div className="text-[#94a3b8] text-xs mt-1">
        {pacing.projected === null ? (
          <>Projected: —</>
        ) : (
          <>
            Projected month-end: <span className="font-semibold text-[#64748b]">{formatCurrency(pacing.projected)}</span>
            {pacing.projectedPct !== null && <> ({Math.round(pacing.projectedPct)}% of goal)</>}
          </>
        )}
        <span className="text-[#cbd5e1]"> · </span>
        MTD <span className="font-semibold text-[#64748b]">{formatCurrency(actual)}</span>
      </div>
    </div>
  )
}

export default function PacingBar({ data, period }: { data: DashboardData; period: PeriodData }) {
  const { org } = data

  const collPacing = computePacing({
    label: period.label,
    dataAsOf: period.dataAsOf,
    actual: org.collections,
    goal: org.collectionsGoal,
    daysComplete: period.daysComplete,
    totalBizDays: period.totalBizDays,
  })
  const prodPacing = computePacing({
    label: period.label,
    dataAsOf: period.dataAsOf,
    actual: org.production,
    goal: org.productionGoal,
    daysComplete: period.daysComplete,
    totalBizDays: period.totalBizDays,
  })

  const elapsed = round(collPacing.monthElapsedPct)
  const { elapsedBasis, dayOfMonth, daysInMonth, businessDaysElapsed, businessDaysInMonth } = collPacing
  const dayCount =
    elapsedBasis === 'office'
      ? `${businessDaysElapsed} of ${businessDaysInMonth} office days`
      : elapsedBasis === 'calendar'
        ? `${dayOfMonth} of ${daysInMonth} days`
        : null

  return (
    <div className="bg-white border border-[#d1dce9] rounded-xl p-4 sm:p-5 mb-6">
      {/* Headline: month elapsed (office days, same count as the Days Left card) */}
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 mb-3">
        <div className="text-[#0f172a] text-sm">
          <span className="font-bold">Month elapsed: </span>
          {elapsed === null || dayCount === null ? (
            <span className="text-[#94a3b8]">—</span>
          ) : (
            <>
              <span className="font-black text-base">{elapsed}%</span>
              <span className="text-[#64748b]"> ({dayCount})</span>
            </>
          )}
          <span className="text-[#94a3b8]"> · data through {period.dataAsOf}</span>
        </div>
      </div>

      {/* Collections first (bonus + goal metric the team watches), then Production */}
      <div className="flex flex-col gap-4">
        <MetricRow title="Collections" actual={org.collections} pacing={collPacing} />
        <MetricRow title="Production" actual={org.production} pacing={prodPacing} />
      </div>
    </div>
  )
}
