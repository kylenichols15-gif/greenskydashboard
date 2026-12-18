# GreenSky Dashboard — Overview Redesign Spec

**Status:** Phase 1 built (in this PR), awaiting team review · **Date:** Dec 18, 2026
**For review by:** Chris (CEO), Tiffany (Regional Ops), Kyle (Owner/CFO)
**Data shown in screenshots:** December 2026, through Dec 16 (BD12 of 20)

---

## Why we're changing it

The old Overview **displayed numbers but didn't tell you what was wrong or what it was worth.** It showed the same date/day three times, spent prime real estate on a countdown, duplicated Production/Collections between a pacing bar and KPI cards, and left most of the screen to a single operational metric (phones). You had to scroll past a full screen of pace before reaching the locations — the part anyone actually acts on.

We reviewed it through the eyes of the four people who open it:

| Who | The question they have in 10 seconds | Old answer | New answer |
|---|---|---|---|
| **Owner / CFO (Kyle)** | Will we hit goal, and where is margin leaking? | Collections pace only | Pace + projection + AR, recare, supplies health + ranked risks |
| **Regional Ops (Tiffany)** | Which locations are behind, and *why*? | 9 equal cards | "Needs Attention" triage list with the reason + $ + a link to act |
| **Office managers / staff** | How's *my* location, what do I do? | Nothing location-specific | Scorecard card + the issues that name their site |
| **CEO (Chris, mobile)** | Ahead or behind, and the one risk? | Pace bar buried under a countdown | Pace + the 5 things to act on, first screen |

The gap was the same for everyone: the dashboard **reported** instead of **flagging and prioritizing.**

---

## What changed in this PR (Phase 1)

1. **Removed the duplication.** Production & Collections now live only in the top pacing bar (with % of goal, % of month, and a straight-line projection). The redundant big-number KPI cards and the top-right "Days Left" card are gone; "8 business days left" moved into the header line.

2. **Added "Needs Attention" — the core change.** An auto-generated, ranked triage list driven by the DEO thresholds we already keep. Mid-month realities are respected: collection-rate, supplies %, and payroll % aren't meaningful until books close, so they're deliberately excluded. Current output (Dec 16):
   - **PB behind pace** — −13 pts · ~$36K short → Bonus
   - **OSB behind pace** — −14 pts · ~$30K short → Bonus
   - **HNS phones 68%** — below the 70% floor → Phones
   - **AR over 90 days: 22%** — $520K, worst HNK 32%, HNR 28% → AR
   - **Hygiene recare under 80%** — 6 sites, worst PB 44% → Hygiene
   Each row links straight to the page to act on it. Ranked by category (money on the table → revenue leak → cash at risk → future production), capped at 5.

3. **Replaced the lonely metric row with a 4-tile health row:** Phone Answer · Hygiene Recare · AR > 90 Days · Supplies % — leading/health indicators that don't duplicate the pacing bar. Supplies shows "not yet booked" until the month closes instead of a blank box. (Payroll % is intentionally omitted — it's a close-of-month figure and is compensation-sensitive.)

4. **Restyled the Location Scorecard** to the clean pacing format: colored top border + pace pill (e.g. "+10 pts" / "−13 pts"), a thin progress bar with a vertical tick at month-elapsed, and "X% of goal · Y% of month." Easy to scan who's ahead vs behind at a glance.

5. **Removed the OSB "ALT DATA / Manual source" tag everywhere** (Overview, Locations, Schedule, YTD, Admin). Osbourne is now on Dentrix Ascend like every other location, so it's shown with no special badge.

6. **One pacing basis on the Overview.** Everything on this screen now reads on calendar-day pacing (business days kept as a secondary note), ending the old "card says Critical, bar says −1 pt" contradiction.

See `docs/overview/` for desktop + mobile screenshots.

---

## Design principles (for the rest of the dashboard)

1. **Flag, don't just display.** Every screen should surface what's off-target and what it's worth, not make the reader hunt.
2. **Respect mid-month vs close-of-month.** Don't show (or flag) a metric that isn't meaningful yet.
3. **One pacing basis** (calendar primary) across all pages.
4. **One action per problem.** Every flagged issue links to the page where you fix it.
5. **Mobile-first for the 60-second read** (Chris checks on his phone).

---

## Roadmap — what we'd do next (for discussion)

**Phase 2 — Direction & roles**
- **Trend arrows** on every KPI: ▲▼ vs last week and vs the same business-day last month, so you can tell if something is improving.
- **Role views** (Kyle / Chris / Tiffany) matching our audience-split protocol — same data, different depth; default to the 60-second CEO view on mobile.

**Phase 3 — Attention everywhere + AI**
- Extend the "Needs Attention" engine across pages (AR, Phones, Hygiene each get their own ranked callouts).
- Wire the same signals into Ask GreenSky AI so "what are my 3 biggest problems right now and the $ impact?" answers from the live numbers.

---

## Open questions for the team

1. **Scorecard order** — keep ahead-first (winners up top, motivational for staff) or flip to **behind-first** (triage-first for ops)? Currently ahead-first; the Attention strip already surfaces the behind-pace sites.
2. **Attention thresholds** — are the right things flagged? e.g. phones at the 70% floor vs the 80% target; AR over-90 at 15%/20%; recare at 80%. Tiffany: anything missing (schedule gaps / open chair time, new-patient pace)?
3. **Dollar estimates** — the "~$36K short" on pace is `goal × %-of-month − collected`. Good enough as a pace gap, or do you want it framed differently?
4. **What belongs on the first screen** for each role — anything here that Chris/Tiffany would cut or add?

---

*Phase 1 is live on the PR preview for review. Nothing is merged to production yet.*
