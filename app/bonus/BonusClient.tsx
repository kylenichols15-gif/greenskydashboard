'use client'

import { LOCATIONS, MONTHLY_GOALS } from '@/lib/data'
import { computePacing } from '@/lib/pacing'
import { useMonth } from '@/lib/contexts/MonthContext'
import { formatCurrency, formatPct } from '@/lib/utils'
import OSBBadge from '@/components/OSBBadge'
import DaysLeft from '@/components/DaysLeft'
import type { DashboardData, PeriodData } from '@/lib/types'

// T1=95%, T2(Bonus)=100%, T3=106%, T4=112%, T5=118%
const TIERS = [
  { label: 'Silver',   tag:'T1', pct: 95,  color: 'text-slate-500',  bg: 'bg-slate-100  border-slate-300',  barColor: '#94A3B8', amount: 500  },
  { label: 'Bonus',    tag:'T2', pct: 100, color: 'text-amber-600',  bg: 'bg-amber-50   border-amber-300',  barColor: '#F59E0B', amount: 1000, isTarget: true },
  { label: 'Gold',     tag:'T3', pct: 106, color: 'text-yellow-600', bg: 'bg-yellow-50  border-yellow-300', barColor: '#EAB308', amount: 1500 },
  { label: 'Sapphire', tag:'T4', pct: 112, color: 'text-cyan-600',   bg: 'bg-cyan-50    border-cyan-300',   barColor: '#06B6D4', amount: 1750 },
  { label: 'Diamond',  tag:'T5', pct: 118, color: 'text-violet-600', bg: 'bg-violet-50  border-violet-300', barColor: '#8B5CF6', amount: 2000 },
] as const

const BAR_MAX = 120

// Card emphasis for locations that have HIT goal (T2 Bonus = 100%+). Keyed to the tier reached so a
// goal-met card is unmistakable vs a plain "behind pace" card — color alone (amber) was ambiguous.
const TIER_CARD: Record<string, { border: string; bg: string; ring: string; text: string }> = {
  T1: { border: 'border-slate-300',  bg: 'bg-slate-50',  ring: 'ring-slate-200',  text: 'text-slate-600'  },
  T2: { border: 'border-amber-400',  bg: 'bg-amber-50',  ring: 'ring-amber-200',  text: 'text-amber-600'  },
  T3: { border: 'border-yellow-400', bg: 'bg-yellow-50', ring: 'ring-yellow-200', text: 'text-yellow-700' },
  T4: { border: 'border-cyan-400',   bg: 'bg-cyan-50',   ring: 'ring-cyan-200',   text: 'text-cyan-700'   },
  T5: { border: 'border-violet-400', bg: 'bg-violet-50', ring: 'ring-violet-200', text: 'text-violet-700' },
}

function getCurrentTier(pct: number) {
  for (let i = TIERS.length - 1; i >= 0; i--) {
    if (pct >= TIERS[i].pct) return TIERS[i]
  }
  return null
}
function getNextTier(pct: number) {
  return TIERS.find(t => pct < t.pct) ?? null
}

// ── Per-location tier model ──────────────────────────────────────────────────
// Most locations (and the org total) use the %-of-goal ladder above. The two Proctor
// locations use absolute-dollar COLLECTION tiers ($25k steps, 4 levels) set by Sarah +
// Tiffany — shown as tier LEVEL only (no payout $). T2 = each location's standing goal
// (PB $275k, PR $180k), so the 100%/goal bar line still lands on T2.
const PROCTOR_TIER_DOLLARS: Record<string, number[]> = {
  PB: [250000, 275000, 300000, 325000],
  PR: [155000, 180000, 205000, 230000],
}
type NTier = { tag: string; label: string; color: string; bg: string; barColor: string; dollar: number; pos: number; isTarget: boolean }
// Normalized tiers for a location. `dollar` = absolute collection threshold; `pos` = bar position
// as % of goal (T2 == 100). dollarMode locations display the tier name instead of a $ figure.
function tiersForLocation(code: string, goal: number): { tiers: NTier[]; dollarMode: boolean } {
  const dollars = PROCTOR_TIER_DOLLARS[code]
  if (dollars) {
    const tiers = dollars.map((d, i) => ({
      tag: TIERS[i].tag, label: TIERS[i].label, color: TIERS[i].color, bg: TIERS[i].bg,
      barColor: TIERS[i].barColor, dollar: d, pos: (d / goal) * 100, isTarget: d === goal,
    }))
    return { tiers, dollarMode: true }
  }
  const tiers = TIERS.map(t => ({
    tag: t.tag, label: t.label, color: t.color, bg: t.bg, barColor: t.barColor,
    dollar: (t.pct / 100) * goal, pos: t.pct, isTarget: 'isTarget' in t && !!t.isTarget,
  }))
  return { tiers, dollarMode: false }
}
function currentTierD(tiers: NTier[], collected: number) {
  for (let i = tiers.length - 1; i >= 0; i--) if (collected >= tiers[i].dollar) return tiers[i]
  return null
}
function nextTierD(tiers: NTier[], collected: number) {
  return tiers.find(t => collected < t.dollar) ?? null
}
function barMaxForTiers(tiers: NTier[], dollarMode: boolean) {
  return dollarMode ? Math.max(BAR_MAX, Math.max(...tiers.map(t => t.pos)) * 1.08) : BAR_MAX
}

function barFillColor(pct: number, pacePct: number) {
  if (pct >= 118) return '#8B5CF6'
  if (pct >= 112) return '#06B6D4'
  if (pct >= 106) return '#EAB308'
  if (pct >= 100) return '#F59E0B'
  if (pct >= 95)  return '#94A3B8'
  if (pct >= pacePct)          return '#10B981'
  const ratio = pct / pacePct
  if (ratio >= 0.85)           return '#F59E0B'
  return '#EF4444'
}

function paceTextColor(pct: number, pacePct: number) {
  if (pct >= 118) return 'text-violet-600'
  if (pct >= 112) return 'text-cyan-600'
  if (pct >= 106) return 'text-yellow-600'
  if (pct >= 100) return 'text-amber-600'
  if (pct >= 95)  return 'text-slate-500'
  if (pct >= pacePct) return 'text-green-600'
  const ratio = pct / pacePct
  if (ratio >= 0.85) return 'text-amber-600'
  return 'text-red-600'
}

export default function BonusClient({
  currentData,
  currentPeriod,
}: {
  currentData:   DashboardData
  currentPeriod: PeriodData
}) {
  const { snapshot } = useMonth()
  const data   = snapshot?.data       ?? currentData
  const period = snapshot?.periodInfo ?? currentPeriod

  const { locations } = data
  const { daysComplete, totalBizDays, daysRemaining, dataAsOf, label } = period

  const pacePct = (daysComplete / totalBizDays) * 100

  const orgTotal = locations.reduce((s, l) => s + l.collections, 0)
  const orgGoal  = Object.values(MONTHLY_GOALS).reduce((s, g) => s + g, 0)
  const orgPct   = (orgTotal / orgGoal) * 100
  const orgTier  = getCurrentTier(orgPct)
  const orgNext  = getNextTier(orgPct)
  const orgDollarToNext = orgNext ? Math.max(0, (orgNext.pct / 100) * orgGoal - orgTotal) : 0
  const orgPerDay = daysRemaining > 0 ? orgDollarToNext / daysRemaining : 0

  const orgProjectedPct  = daysComplete > 0 ? (orgTotal / daysComplete) * totalBizDays / orgGoal * 100 : orgPct
  const orgProjectedTier = getCurrentTier(orgProjectedPct)

  const paceBarLeft = Math.min((pacePct / BAR_MAX) * 100, 99)

  // Calendar month-elapsed companion (additive; the bars keep their business-day pace markers).
  const orgPacing    = computePacing({ label, dataAsOf, actual: orgTotal, goal: orgGoal, daysComplete, totalBizDays })
  const monthElapsed = orgPacing.monthElapsedPct === null ? null : Math.round(orgPacing.monthElapsedPct)

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-[#eff6ff] border border-[#2563eb]/20 rounded-xl p-6 mb-8">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-2xl">💰</span>
              <h1 className="text-[#0f172a] text-2xl font-bold">
                {label} Bonus Race
              </h1>
            </div>
            <p className="text-[#64748b] text-sm">
              Hit your collection goal and the whole team gets paid. Every dollar counts!
              {snapshot && <span className="text-amber-600 font-semibold ml-2">▸ Historical — {label}</span>}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#64748b]">
              <span>Day {daysComplete} of {totalBizDays}</span>
              <div className="w-32 h-1.5 bg-[#f1f5fb] rounded-full overflow-hidden">
                <div className="h-full bg-[#F59E0B] rounded-full" style={{ width: `${pacePct}%` }} />
              </div>
              <span>{Math.round(pacePct)}% <span className="text-[#94a3b8] text-xs">biz days</span></span>
              <span className="text-[#94a3b8]">·</span>
              <span className="text-[#94a3b8] text-xs">
                Month elapsed {monthElapsed === null ? '—' : `${monthElapsed}% (${orgPacing.dayOfMonth}/${orgPacing.daysInMonth} days)`}
              </span>
              <span className="text-[#94a3b8]">·</span>
              <span className="text-[#94a3b8] text-xs">Data as of {dataAsOf}</span>
            </div>
          </div>
          <DaysLeft period={period} />
        </div>
      </div>

      {/* Tier Legend */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-8">
        {TIERS.map(tier => (
          <div key={tier.label} className={`rounded-xl border px-4 py-3 text-center relative ${tier.bg} ${'isTarget' in tier && tier.isTarget ? 'ring-1 ring-amber-400/40' : ''}`}>
            {'isTarget' in tier && tier.isTarget && (
              <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-amber-400 text-white text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap">THE TARGET</div>
            )}
            <div className={`font-bold text-sm ${tier.color}`}>{tier.tag} — {tier.label}</div>
            <div className={`text-xs mt-0.5 opacity-70 ${tier.color}`}>{tier.pct}% of Goal</div>
            <div className={`font-bold text-lg mt-1 ${tier.color}`}>{tier.pct}%</div>
          </div>
        ))}
      </div>
      <p className="text-[#94a3b8] text-xs -mt-6 mb-8">
        Proctor Bardstown &amp; Radcliff use their own fixed-dollar collection tiers ($25k steps, T1–T4) set by Sarah &amp; Tiffany — shown by tier level on each location card below.
      </p>

      {/* Org Total */}
      <div className="bg-white border border-[#d1dce9] rounded-xl p-5 mb-6">
        <div className="flex items-center justify-between mb-1">
          <div className="text-[#64748b] text-xs font-semibold uppercase tracking-wider">Organization Total</div>
          <div className={`text-2xl font-bold ${paceTextColor(orgPct, pacePct)}`}>
            {formatPct(orgPct, 1)} of Goal
          </div>
        </div>
        <div className="flex items-center gap-2 mb-3">
          {orgProjectedTier ? (
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${orgProjectedTier.bg} ${orgProjectedTier.color}`}>
              On pace for {orgProjectedTier.tag} — {orgProjectedTier.label} ({formatPct(orgProjectedPct, 0)} projected)
            </span>
          ) : (
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full border bg-red-50 border-red-200 text-red-600">
              Projected {formatPct(orgProjectedPct, 0)} — no tier at current pace
            </span>
          )}
        </div>

        <div className="relative" style={{ paddingTop: 14 }}>
          <div className="absolute top-0 flex flex-col items-center" style={{ left: `${paceBarLeft}%`, transform: 'translateX(-50%)' }}>
            <span className="text-[9px] font-bold uppercase tracking-wide text-slate-400 leading-none whitespace-nowrap">pace</span>
            <div style={{ width:0, height:0, borderLeft:'3.5px solid transparent', borderRight:'3.5px solid transparent', borderTop:'4px solid #94a3b8', marginTop:1 }} />
          </div>
          <div className="relative h-5 bg-[#f1f5fb] rounded-full overflow-hidden mb-1">
            <div className="h-full rounded-full transition-all" style={{ width: `${Math.min((orgPct / BAR_MAX) * 100, 100)}%`, backgroundColor: barFillColor(orgPct, pacePct) }} />
            {TIERS.map(t => (
              <div key={t.tag} className="absolute top-0 h-full w-px bg-[#cbd5e1]" style={{ left: `${(t.pct / BAR_MAX) * 100}%` }} />
            ))}
            <div className="absolute top-0 h-full w-0.5 bg-white/80" style={{ left: `${paceBarLeft}%`, transform: 'translateX(-50%)', zIndex:10, boxShadow:'0 0 2px rgba(0,0,0,0.3)' }} />
          </div>
        </div>
        {/* Milestone ladder — exactly what each tier is worth, left→right */}
        <div className="text-[#64748b] text-[11px] font-semibold uppercase tracking-wider mb-1.5">Tier milestones (collections)</div>
        <div className="grid grid-cols-5 gap-1.5 mb-4">
          {TIERS.map(t => {
            const dollarAt = (t.pct / 100) * orgGoal
            const reached  = orgTotal >= dollarAt
            const isNext   = !reached && orgNext?.tag === t.tag
            const isTarget = 'isTarget' in t && t.isTarget
            return (
              <div
                key={t.tag}
                className={`relative rounded-lg border px-2 py-2 text-center ${
                  reached ? `${t.bg} ${t.color} border-current`
                  : isNext ? 'bg-amber-50 border-amber-300 text-amber-600 ring-1 ring-amber-300'
                  : 'bg-[#f8fafc] border-[#e2e8f0] text-[#94a3b8]'
                }`}
              >
                {isTarget && (
                  <div className="absolute -top-2 left-1/2 -translate-x-1/2 bg-amber-400 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full whitespace-nowrap">GOAL</div>
                )}
                <div className="font-bold text-xs leading-tight">{t.tag} · {t.label}</div>
                <div className="text-[10px] opacity-75 leading-tight">{t.pct}% of goal</div>
                <div className="font-bold text-sm mt-0.5 leading-tight">{formatCurrency(dollarAt, true)}</div>
                <div className="text-[10px] mt-0.5 leading-tight">{reached ? '✓ reached' : isNext ? '← next up' : ' '}</div>
              </div>
            )
          })}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          <div>
            <div className="text-[#64748b] text-xs">Collected</div>
            <div className="text-[#0f172a] font-bold">{formatCurrency(orgTotal)}</div>
            <div className="text-[#64748b] text-xs">{locations.length} locations</div>
          </div>
          <div>
            <div className="text-[#64748b] text-xs">Goal (T2 Bonus)</div>
            <div className="text-[#0f172a] font-bold">{formatCurrency(orgGoal)}</div>
            <div className="text-[#64748b] text-xs">100% = bonus for all</div>
          </div>
          <div>
            <div className="text-[#64748b] text-xs">Bridge to Bonus</div>
            <div className="text-red-600 font-bold">{formatCurrency(Math.max(0, orgGoal - orgTotal), true)}</div>
            <div className="text-[#64748b] text-xs">needed to hit T2</div>
          </div>
          <div>
            <div className="text-[#64748b] text-xs">Projected Final</div>
            <div className={`font-bold ${paceTextColor(orgProjectedPct, 100)}`}>{formatPct(orgProjectedPct, 0)}</div>
            <div className="text-[#64748b] text-xs">if pace holds</div>
          </div>
        </div>
      </div>

      {/* Motivational callout */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-8 text-center">
        <div className="text-amber-600 font-bold text-lg mb-1">
          💪 The race is ON! {daysRemaining} days to close the gap and earn that bonus!
        </div>
        {orgNext && orgPerDay > 0 && (
          <div className="text-[#475569] text-sm">
            We need <strong className="text-amber-600">{formatCurrency(orgPerDay, true)}/day</strong> org-wide to reach {orgNext.label}.
            Schedule, collect, follow up — let&apos;s make it happen!
          </div>
        )}
      </div>

      {/* Per-location */}
      <h2 className="text-[#64748b] text-xs font-semibold uppercase tracking-wider mb-4">Location Breakdown</h2>
      <div className="flex flex-col gap-4">
        {[...locations].sort((a, b) => {
          const pctA = (a.collections / (MONTHLY_GOALS[a.code] ?? 100000)) * 100
          const pctB = (b.collections / (MONTHLY_GOALS[b.code] ?? 100000)) * 100
          return pctB - pctA
        }).map((loc, i) => {
          const meta  = LOCATIONS.find(l => l.code === loc.code)
          const goal  = MONTHLY_GOALS[loc.code] ?? 100000
          const { tiers: nts, dollarMode } = tiersForLocation(loc.code, goal)
          const barMax = barMaxForTiers(nts, dollarMode)
          const pct   = (loc.collections / goal) * 100
          const tier  = currentTierD(nts, loc.collections)
          const next  = nextTierD(nts, loc.collections)
          const dollarToNext = next ? Math.max(0, next.dollar - loc.collections) : 0
          const perDay = daysRemaining > 0 ? dollarToNext / daysRemaining : 0
          const barWidth = Math.min((pct / barMax) * 100, 100)
          const fill = tier ? tier.barColor : barFillColor(pct, pacePct)
          const locPaceLeft = Math.min((pacePct / barMax) * 100, 99)

          const projectedColl = daysComplete > 0 ? (loc.collections / daysComplete) * totalBizDays : loc.collections
          const projectedPct  = (projectedColl / goal) * 100
          const projectedTier = currentTierD(nts, projectedColl)

          const ratio       = pct / pacePct
          const aheadOfPace = pct >= pacePct

          const goalMet = pct >= 100              // T2 Bonus = the goal
          const emph    = goalMet && tier ? TIER_CARD[tier.tag] : null

          return (
            <div
              key={loc.code}
              className={`rounded-xl p-5 transition-all ${
                emph
                  ? `border-2 ${emph.border} ${emph.bg} shadow-md ring-1 ${emph.ring}`
                  : 'bg-white border border-[#d1dce9]'
              }`}
            >
              {emph && (
                <div className={`inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide mb-3 ${emph.text}`}>
                  🎉 {tier!.tag === 'T2' ? 'Goal met — bonus earned' : `Goal beat — ${tier!.label} tier`}
                </div>
              )}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-3">
                  <span className="text-[#64748b] text-sm font-bold">{goalMet ? '🏆' : `#${i + 1}`}</span>
                  <span className="bg-[#2563eb]/10 text-[#2563eb] text-sm font-bold px-3 py-1 rounded border border-[#2563eb]/20">{loc.code}</span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[#0f172a] font-semibold">{meta?.name}</span>
                      {loc.isOSB && <OSBBadge />}
                    </div>
                    <div className="text-[#64748b] text-xs">{meta?.brand}</div>
                  </div>
                </div>

                {tier ? (
                  <span className={`px-3 py-1 rounded-lg border text-sm font-bold ${tier.color} ${tier.bg}`}>
                    {tier.tag} — {tier.label} ✓
                  </span>
                ) : projectedTier && aheadOfPace ? (
                  <span className={`px-3 py-1 rounded-lg border text-sm font-semibold ${projectedTier.color} ${projectedTier.bg}`}>
                    On Pace → {projectedTier.tag} {projectedTier.label}
                  </span>
                ) : projectedTier && ratio >= 0.85 ? (
                  <span className="px-3 py-1 rounded-lg border text-sm font-semibold text-amber-600 bg-amber-50 border-amber-300">
                    Close → {projectedTier.tag} {projectedTier.label} projected
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-lg border text-sm font-medium text-red-600 bg-red-50 border-red-200">
                    Behind Pace
                  </span>
                )}
              </div>

              <div className="mb-2">
                <div className="flex justify-between text-xs text-[#64748b] mb-1.5">
                  <span>{formatCurrency(loc.collections)} collected · <span className="font-medium">projected {formatPct(projectedPct, 0)}</span></span>
                  <span className="font-semibold" style={{ color: fill }}>{formatPct(pct, 1)} of {formatCurrency(goal, true)} goal</span>
                </div>
                <div className="relative" style={{ paddingTop: 14 }}>
                  <div className="absolute top-0 flex flex-col items-center" style={{ left: `${locPaceLeft}%`, transform: 'translateX(-50%)' }}>
                    <span className="text-[9px] font-bold uppercase tracking-wide text-slate-400 leading-none whitespace-nowrap">pace</span>
                    <div style={{ width:0, height:0, borderLeft:'3.5px solid transparent', borderRight:'3.5px solid transparent', borderTop:'4px solid #94a3b8', marginTop:1 }} />
                  </div>
                  <div className="relative h-4 bg-[#f1f5fb] rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${barWidth}%`, backgroundColor: fill }} />
                    {nts.map(t => (
                      <div key={t.tag} className="absolute top-0 h-full w-px bg-[#cbd5e1]" style={{ left: `${(t.pos / barMax) * 100}%` }} />
                    ))}
                    <div className="absolute top-0 h-full w-0.5 bg-white/80" style={{ left: `${locPaceLeft}%`, transform: 'translateX(-50%)', zIndex:10, boxShadow:'0 0 2px rgba(0,0,0,0.3)' }} />
                  </div>
                </div>
              </div>

              <div className="text-[#64748b] text-[11px] font-semibold uppercase tracking-wider mb-1.5">
                Tier milestones{dollarMode ? ' (fixed-dollar)' : ''}
              </div>
              <div className={`grid ${dollarMode ? 'grid-cols-4' : 'grid-cols-5'} gap-1.5 mb-3`}>
                {nts.map(t => {
                  const reached    = loc.collections >= t.dollar
                  const isNext     = !reached && t === next
                  const isProjected = !reached && projectedTier?.tag === t.tag
                  const isTarget   = t.isTarget
                  return (
                    <div
                      key={t.tag}
                      className={`relative rounded-lg border px-2 py-2 text-center transition-all ${
                        reached
                          ? `${t.bg} ${t.color} border-current font-semibold`
                          : isProjected && aheadOfPace
                          ? `${t.bg} ${t.color} border-current font-semibold ring-1 ring-current opacity-70`
                          : isNext
                          ? 'bg-amber-50 border-amber-300 text-amber-600 font-semibold ring-1 ring-amber-300'
                          : 'bg-[#f8fafc] border-[#e2e8f0] text-[#94a3b8]'
                      }`}
                    >
                      {isTarget && (
                        <div className="absolute -top-2 left-1/2 -translate-x-1/2 bg-amber-400 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full whitespace-nowrap">GOAL</div>
                      )}
                      <div className="font-bold text-xs leading-tight">{t.tag} · {t.label}</div>
                      <div className="font-bold text-sm mt-0.5 leading-tight">{formatCurrency(t.dollar, true)}</div>
                      {!dollarMode && <div className="text-[10px] opacity-75 leading-tight">{Math.round(t.pos)}% of goal</div>}
                      <div className="text-[10px] mt-0.5 leading-tight">
                        {reached ? '✓ reached' : isProjected && aheadOfPace ? '→ on pace' : isNext ? '← next up' : ' '}
                      </div>
                    </div>
                  )
                })}
              </div>

              {next && dollarToNext > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                  <div>
                    <span className="text-amber-600 font-semibold">💰 Unlock {next.label}</span>
                    <span className="text-[#64748b] text-sm"> — Collect {formatCurrency(dollarToNext, true)} more</span>
                  </div>
                  <div className="text-sm">
                    <span className="text-[#64748b]">That&apos;s </span>
                    <span className="text-amber-600 font-semibold">{formatCurrency(perDay, true)}/day</span>
                    <span className="text-[#64748b]"> for {daysRemaining} days</span>
                  </div>
                </div>
              )}
              {!next && tier && (
                <div className="mt-2 text-sm font-semibold text-center" style={{ color: tier.barColor }}>
                  {tier.tag === 'T5' ? '💎' : '🏆'} {tier.label} tier achieved — top tier reached!
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
