'use client'

import Link from 'next/link'
import { BENCHMARKS, MONTHLY_GOALS } from '@/lib/data'
import { computePacing } from '@/lib/pacing'
import { formatCurrency } from '@/lib/utils'
import type { DashboardData, PeriodData } from '@/lib/types'

type Sev = 'red' | 'amber'

type Item = {
  sev:    Sev
  pri:    number      // lower = surfaced first
  score:  number      // tie-breaker within a category (bigger = worse)
  label:  string      // bold lead (e.g. "PB behind pace")
  detail: string      // plain continuation
  chip?:  string      // right-side magnitude (e.g. "~$36K short")
  href:   string
}

const DOT: Record<Sev, string> = { red: 'bg-red-500', amber: 'bg-amber-500' }
const CHIP: Record<Sev, string> = {
  red:   'bg-red-100 text-red-700',
  amber: 'bg-amber-100 text-amber-700',
}

// Auto-generate the few things worth acting on right now, ranked. Mid-month realities:
// collection-rate / supplies / payroll aren't meaningful until books close, so they're excluded.
function buildItems(data: DashboardData, period: PeriodData): Item[] {
  const items: Item[] = []
  const { locations, ar } = data
  const elapsedFrac = (() => {
    const p = computePacing({ label: period.label, dataAsOf: period.dataAsOf, actual: 0, goal: 1, daysComplete: period.daysComplete, totalBizDays: period.totalBizDays })
    return p.monthElapsedPct === null ? null : p.monthElapsedPct / 100
  })()

  // 1 ── Locations behind pace (money on the table right now) ── top 2 by $ gap
  const behind = locations
    .filter(l => l.code in MONTHLY_GOALS)
    .map(l => {
      const goal = MONTHLY_GOALS[l.code]
      const pacing = computePacing({ label: period.label, dataAsOf: period.dataAsOf, actual: l.collections, goal, daysComplete: period.daysComplete, totalBizDays: period.totalBizDays })
      const dpts = pacing.paceDelta === null ? 0 : Math.round(pacing.paceDelta)
      const gap = elapsedFrac === null ? 0 : Math.max(goal * elapsedFrac - l.collections, 0)
      return { code: l.code, dpts, gap, status: pacing.status }
    })
    .filter(x => x.status === 'behind')          // worse than -10 pts
    .sort((a, b) => b.gap - a.gap)
    .slice(0, 2)
  for (const b of behind) {
    items.push({
      sev: 'red', pri: 1, score: b.gap,
      label: `${b.code} behind pace`,
      detail: `${b.dpts} pts under month-elapsed`,
      chip: `~${formatCurrency(b.gap, true)} short`,
      href: '/bonus',
    })
  }

  // 2 ── Phone answer below the 70% floor (direct revenue leak)
  const phoneFloor = BENCHMARKS.phone_answer_rate.flagBelow
  const phones = locations.filter(l => l.phoneAnswerRate > 0 && l.phoneAnswerRate < phoneFloor)
    .sort((a, b) => a.phoneAnswerRate - b.phoneAnswerRate)
  for (const p of phones.slice(0, 1)) {
    items.push({
      sev: 'red', pri: 2, score: phoneFloor - p.phoneAnswerRate,
      label: `${p.code} phones ${p.phoneAnswerRate.toFixed(0)}%`,
      detail: `below the ${phoneFloor}% floor — unanswered calls = lost patients`,
      href: '/phones',
    })
  }

  // 3 ── AR over 90 days (cash at risk)
  if (ar && ar.pcts && ar.pcts.d90plus >= 15) {
    const worst = (ar.locations ?? [])
      .slice()
      .sort((a, b) => b.pct90plus - a.pct90plus)
      .slice(0, 2)
      .map(l => `${l.code} ${l.pct90plus.toFixed(0)}%`)
      .join(', ')
    items.push({
      sev: ar.pcts.d90plus >= 20 ? 'red' : 'amber', pri: 3, score: ar.pcts.d90plus,
      label: `AR over 90 days: ${ar.pcts.d90plus.toFixed(0)}%`,
      detail: worst ? `worst: ${worst}` : 'above the 15% target',
      chip: formatCurrency(ar.buckets.d90plus, true),
      href: '/ar',
    })
  }

  // 4 ── Hygiene recare under target (near-term production driver)
  const recareFloor = BENCHMARKS.hygiene_recare.flagBelow
  const lowRecare = locations.filter(l => l.recareRate > 0 && l.recareRate < recareFloor)
    .sort((a, b) => a.recareRate - b.recareRate)
  if (lowRecare.length) {
    const worst = lowRecare[0]
    items.push({
      sev: worst.recareRate < 60 ? 'red' : 'amber', pri: 4, score: recareFloor - worst.recareRate,
      label: `Hygiene recare under ${recareFloor}%`,
      detail: `${lowRecare.length} site${lowRecare.length > 1 ? 's' : ''} — worst ${worst.code} ${worst.recareRate.toFixed(0)}%`,
      href: '/hygiene',
    })
  }

  return items
    .sort((a, b) => a.pri - b.pri || b.score - a.score)
    .slice(0, 5)
}

export default function AttentionStrip({ data, period }: { data: DashboardData; period: PeriodData }) {
  const items = buildItems(data, period)

  return (
    <div className="bg-white border border-[#d1dce9] rounded-xl p-4 sm:p-5 mb-6">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-[#0f172a] text-sm font-bold">Needs Attention</h2>
        {items.length > 0 && (
          <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-red-100 text-red-700">
            {items.length} to review
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <div className="text-[#64748b] text-sm flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-green-500" />
          All clear — every location on pace and key indicators within target.
        </div>
      ) : (
        <ul className="flex flex-col divide-y divide-[#eef2f7]">
          {items.map((it, i) => (
            <li key={i}>
              <Link href={it.href} className="flex items-center gap-3 py-2 -mx-1 px-1 rounded-lg hover:bg-[#f8fafc] transition-colors">
                <span className={`shrink-0 w-2 h-2 rounded-full ${DOT[it.sev]}`} />
                <span className="flex-1 text-sm text-[#334155] leading-snug">
                  <span className="font-semibold text-[#0f172a]">{it.label}</span>
                  <span className="text-[#94a3b8]"> — </span>
                  {it.detail}
                </span>
                {it.chip && (
                  <span className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full ${CHIP[it.sev]}`}>
                    {it.chip}
                  </span>
                )}
                <span className="shrink-0 text-[#cbd5e1] text-xs">›</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
