import Anthropic from '@anthropic-ai/sdk'
import { NextRequest } from 'next/server'
import { DEMO_DATA, PERIOD_INFO } from '@/lib/data'
import { COOKIE, isValidSession } from '@/lib/auth'
import { computePacing, paceDeltaLabel, type Pacing } from '@/lib/pacing'

function paceLine(name: string, p: Pacing): string {
  if (!p.hasPacing || p.monthElapsedPct === null) return `${name}: pacing unavailable`
  const proj = p.projected === null ? '—' : `$${Math.round(p.projected).toLocaleString()}`
  const projPct = p.projectedPct === null ? '' : ` (${Math.round(p.projectedPct)}% of goal)`
  return `${name}: ${Math.round(p.goalPct!)}% of goal hit vs ${Math.round(p.monthElapsedPct)}% of month elapsed → ${paceDeltaLabel(p.paceDelta)} (${p.status}); projected month-end ${proj}${projPct}`
}

function buildSystemPrompt() {
  const { period, org, locations } = DEMO_DATA
  const collPacing = computePacing({ label: PERIOD_INFO.label, dataAsOf: PERIOD_INFO.dataAsOf, actual: org.collections, goal: org.collectionsGoal, daysComplete: PERIOD_INFO.daysComplete, totalBizDays: PERIOD_INFO.totalBizDays })
  const prodPacing = computePacing({ label: PERIOD_INFO.label, dataAsOf: PERIOD_INFO.dataAsOf, actual: org.production, goal: org.productionGoal, daysComplete: PERIOD_INFO.daysComplete, totalBizDays: PERIOD_INFO.totalBizDays })
  return `You are the GreenSky Dental executive AI assistant. You have access to current performance data for GreenSky Dental, a 7-location DSO in Kentucky.

CURRENT PERIOD: ${period}
ORG PRODUCTION: $${org.production.toLocaleString()} vs $${org.productionGoal.toLocaleString()} goal (${Math.round(org.production / org.productionGoal * 100)}% to goal)
ORG COLLECTIONS: $${org.collections.toLocaleString()} (${Math.round(org.collections / org.production * 100)}% collection rate)
PHONE ANSWER RATE: ${org.phoneAnswerRate}% (target: 80%)

MTD PACING (data through ${PERIOD_INFO.dataAsOf} · ${collPacing.monthElapsedPct === null ? '—' : Math.round(collPacing.monthElapsedPct)}% of the month elapsed in office days, ${PERIOD_INFO.daysComplete} of ${PERIOD_INFO.totalBizDays}):
- ${paceLine('Collections', collPacing)}
- ${paceLine('Production', prodPacing)}
When asked "are we on pace?", compare % of goal hit against % of month elapsed (office days): ahead if goal% ≥ elapsed%, behind otherwise. paceDelta is in percentage points. Elapsed is based on the data-through date, not today.

LOCATION SUMMARY:
${locations.map(l => `${l.code}: $${l.production.toLocaleString()} production, ${l.phoneAnswerRate}% phones, status: ${l.status}`).join('\n')}

DEO BENCHMARKS: NOI 20-25%, Supplies <6%, Lab <8%, Payroll <28%, Phone Answer >80%, Collections Rate >98%

RULES:
- Lead with the answer, then support it with data
- Quantify everything — no vague statements
- LT (Lincoln Trail) has an active legal/tax matter — acknowledge it exists if asked but do NOT surface details or analyze it; redirect the user to handle it directly
- OSB data is manual/approximate — always note this when referencing OSB
- Never include compensation data in responses
- EBITDA framing on all operational questions
- If asked about Iron Bridge, clarify it is a management entity and does not have clinical/production metrics`
}

export async function POST(req: NextRequest) {
  // Also enforced in proxy.ts; repeated here because every call spends on the Anthropic key.
  if (!isValidSession('dashboard', req.cookies.get(COOKIE.dashboard)?.value)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { messages } = await req.json()
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

  const response = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 1024,
    system: buildSystemPrompt(),
    messages,
  })

  const text = response.content[0].type === 'text' ? response.content[0].text : ''
  return new Response(JSON.stringify({ text }), {
    headers: { 'Content-Type': 'application/json' },
  })
}
