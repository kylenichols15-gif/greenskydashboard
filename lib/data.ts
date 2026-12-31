export const LOCATIONS = [
  { code: 'LKW', name: 'H&N Lakewood',        brand: 'Harvey & Nichols', isOSB: false },
  { code: 'LT',  name: 'H&N Lincoln Trail',   brand: 'Harvey & Nichols', isOSB: false },
  { code: 'HNR', name: 'H&N Radcliff',        brand: 'Harvey & Nichols', isOSB: false },
  { code: 'HNS', name: 'H&N Shepherdsville',  brand: 'Harvey & Nichols', isOSB: false },
  { code: 'HNK', name: 'H&N King',            brand: 'Harvey & Nichols', isOSB: false },
  { code: 'PB',  name: 'Proctor Bardstown',   brand: 'Proctor Family',   isOSB: false },
  { code: 'PR',  name: 'Proctor Radcliff',    brand: 'Proctor Family',   isOSB: false },
  { code: 'OSB', name: 'Osbourne Family',     brand: 'Osbourne',         isOSB: true  },
]

// Bonus race collection goals (100% = $1,000 bonus tier). LT: $210K → $195K effective June 2026 (per Kyle 6/9/2026). PR: $140K → $180K (per Kyle 9/15/2026)
export const MONTHLY_GOALS: Record<string, number> = {
  LKW: 335000, LT: 195000, HNR: 130000, HNS: 100000, HNK: 80000, PB: 275000, PR: 180000, OSB: 210000,
}

// Production goals (location production tracking). Base = 2× collection goal; PR $450K and PB $687.5K set to a 40% collection-rate target (PR $180K, PB $275K bonus) — per Kyle 9/15/2026
export const MONTHLY_PROD_GOALS: Record<string, number> = {
  LKW: 670000, LT: 390000, HNR: 260000, HNS: 200000, HNK: 160000, PB: 687500, PR: 450000, OSB: 420000,
}

// Individual doctor monthly collections goals — key must match DEMO_DATA.doctors[].name exactly
export const DOCTOR_COLL_GOALS: Record<string, number> = {
  'Nichols, Christopher':  150000,
  'Nichols, Patrick':      100000,
  'Osbourne, Brian':       110000,
  'Proctor, Sarah':        150000,
  'Gleason, Robert':        70000,
  'Walters, Carrie':        70000,
  'Connolly, Noah':        100000,
  'Decker Haycraft, Kara':  70000,
  'Chadwick, Evan':         70000,
  'Ballard, Erin':          90000,
  'Skaggs, Ernest':         55000,
  "Weathers, L'Cris":      100000,
  'Harvey, Mark':           15000,
  'King, Susan':            70000,
  'Werner, Andrew':         60000,   // OSB associate — collections goal per Kyle 8/26/2026
  'Charek, Benjamin':       70000,   // new-dentist baseline minimum per Chris 12/22/2026
  'Cottrell, Caitlin':      70000,   // new-dentist baseline minimum per Chris 12/22/2026
  'Vong, Harrison':        70000,   // new-dentist baseline minimum (Kyle 12/29/2026)
  'Bone, Victoria':        70000,   // new-dentist baseline minimum (Kyle 12/29/2026)
  'Morgan, Kennedy':       70000,   // new-dentist baseline minimum (Kyle 12/29/2026)
}

// Trailing collection rate per doctor, % of gross production collected (sum of collections / sum of gross production over
// the closed months in lib/months, Jan-Nov 2026). Recompute when a month closes; becomes a full trailing 12 with Dec 2026.
const ORG_COLL_RATE = 50.1   // company average: used for new doctors with fewer than 4 closed months (Charek, Cottrell, Vong, Bone, Morgan)
const DOCTOR_COLL_RATE: Record<string, number> = {
  "Nichols, Christopher":   47.8,
  "Nichols, Patrick":       57.6,
  "Osbourne, Brian":        77.3,
  "Proctor, Sarah":         42.3,
  "Gleason, Robert":        50.7,
  "Walters, Carrie":        50.1,
  "Connolly, Noah":         45.7,
  "Decker Haycraft, Kara":  52.0,
  "Chadwick, Evan":         49.1,
  "Ballard, Erin":          40.1,
  "Skaggs, Ernest":         61.9,
  "Weathers, L'Cris":       37.5,
  "Harvey, Mark":           58.9,
  "King, Susan":            56.8,
  "Werner, Andrew":         45.6,
}

// Individual doctor monthly gross production goals = collections goal / trailing collection rate, nearest $1K
// (Chris 12/22/2026, approved by Kyle 12/29/2026; replaces the 130% rule)
export const PROVIDER_GOALS: Record<string, number> = Object.fromEntries(
  Object.entries(DOCTOR_COLL_GOALS).map(([name, goal]) =>
    [name, Math.round(goal / ((DOCTOR_COLL_RATE[name] ?? ORG_COLL_RATE) / 100) / 1000) * 1000]),
)

export const BENCHMARKS = {
  NOI:               { target: 22.5, flagBelow: 18 },
  supplies_pct:      { target: 5.5,  flagAbove: 6.5 },
  lab_pct:           { target: 7.5,  flagAbove: 8.5 },
  payroll_pct:       { target: 27,   flagAbove: 30 },
  hygiene_recare:    { target: 85,   flagBelow: 80 },
  phone_answer_rate: { target: 80,   flagBelow: 70 },
  collections_rate:  { target: 98,   flagBelow: 95 },
  chair_utilization: { target: 85,   flagBelow: 75 },
}

// December 2026 — BD20 of 20 (Dec 2026 = 20 biz days: 23 weekdays − closed 12/24, 12/25, 12/31).
// November 2026 FINAL frozen at lib/months/2026-11.ts (prod $2,736,806 · coll $1,482,799 · 656 NP).
// Production: ALL 8 locations = ProviderTotals (NN) (12/01–MM/DD, Providers: All included) GROSS Procedure Charges
//   $3,133,283, split to location by Dec P/C-Summary(NN) per-provider weights (ties to PT grand).
//   King + Osbourne unified on GROSS. New hires map via Dec P/C; add to NEWPROV_LOC if they hit PT before P/C. ORG production $3,133,283.
// COLLECTIONS = DepositSlip (NN) 12/01–MM/DD MTD by location (source of truth). Org $1,471,473.
// PPP (NN) patient counts. NP (NN). Hours = Time Clock 12/01–MM/DD.
// Providers: full roster = ProviderTotals gross (incl King/OSB). ytd base/roster/location-stock from FROZEN 2026-11.ts.
// AR = AgedReceivables (NN). DH schedule = (NN). Phones = Mango Dec MTD. Recare carried 11/30. Goals carried.
export const PERIOD_INFO = {
  label:          'December 2026',
  dataAsOf:       'Dec 31',
  totalBizDays:   20,
  daysComplete:   20,
  daysRemaining:  0,
}

export const DEMO_DATA = {
  period: 'December 2026',
  org: {
    production:      3133283,
    productionGoal:  3237500,
    collections:     1471473,
    collectionsGoal: 1505000,
    newPatients:     719,
    activePatients:  2531,
    phoneAnswerRate: 74.9,
    hygieneRecare:   73,
    suppliesPct:     0,
  },

  asOf: { phones: 'Dec 18', supplies: 'Dec pending', activeHygiene: 'Dec 9' },

  locations: [
    { code:'LKW', production:868653, collections:387142, collectionRate:44.6, newPatients:130, newPatientsGoal:120, recareRate:79, phoneAnswerRate: 79, activePatients:534, activeHygienePatients:5385, suppliesPct:0, status:'on_pace' },
    { code:'LT', production:386913, collections:155571, collectionRate:40.2, newPatients:68, newPatientsGoal:80, recareRate:85, phoneAnswerRate: 77, activePatients:421, activeHygienePatients:3046, suppliesPct:0, status:'on_pace' },
    { code:'HNR', production:188306, collections:155076, collectionRate:82.4, newPatients:57, newPatientsGoal:80, recareRate:69, phoneAnswerRate: 77, activePatients:298, activeHygienePatients:1622, suppliesPct:0, status:'on_pace' },
    { code:'HNS', production:341553, collections:135314, collectionRate:39.6, newPatients:124, newPatientsGoal:40, recareRate:58, phoneAnswerRate: 67, activePatients:276, activeHygienePatients:675, suppliesPct:0, status:'watch' },
    { code:'HNK', production:138667, collections:50790, collectionRate:36.6, newPatients:75, newPatientsGoal:40, recareRate:76, phoneAnswerRate: 75, activePatients:0, activeHygienePatients:689, suppliesPct:0, status:'watch' },
    { code:'PB', production:523616, collections:257290, collectionRate:49.1, newPatients:86, newPatientsGoal:120, recareRate:44, phoneAnswerRate: 75, activePatients:389, activeHygienePatients:1061, suppliesPct:0, status:'on_pace' },
    { code:'PR', production:360525, collections:178306, collectionRate:49.5, newPatients:111, newPatientsGoal:80, recareRate:46, phoneAnswerRate: 76, activePatients:321, activeHygienePatients:706, suppliesPct:0, status:'on_pace' },
    { code:'OSB', production:325050, collections:151984, collectionRate:46.8, newPatients:68, newPatientsGoal:80, recareRate:84, phoneAnswerRate: 70, activePatients:292, activeHygienePatients:3060, suppliesPct:0, status:'on_pace', isOSB:true },
  ],

  doctors: [
    { name:'Nichols, Christopher', locationCode:'LKW', grossProd:512555,collections:193147,collRate:37.7, prodPerDay:25628, daysWorked:20, ytdProd:4332014, patientCount:381, prodPerPatient:1345 },
    { name:"Weathers, L'Cris", locationCode:'PR', grossProd:239082,collections:79428,collRate:33.2, prodPerDay:11954, daysWorked:20, ytdProd:2642432, patientCount:465, prodPerPatient:514 },
    { name:'Proctor, Sarah', locationCode:'PB', grossProd:230560,collections:124235,collRate:53.9, prodPerDay:11528, daysWorked:20, ytdProd:3271648, patientCount:440, prodPerPatient:524 },
    { name:'Nichols, Patrick', locationCode:'LT', grossProd:215320,collections:98043,collRate:45.5, prodPerDay:10766, daysWorked:20, ytdProd:2029416, patientCount:661, prodPerPatient:326 },
    { name:'Connolly, Noah', locationCode:'HNS', grossProd:197336,collections:91715,collRate:46.5, prodPerDay:9867, daysWorked:20, ytdProd:2176367, patientCount:418, prodPerPatient:472 },
    { name:'Vong, Harrison', locationCode:'PB', grossProd:172278,collections:54788,collRate:31.8, prodPerDay:8614, daysWorked:20, ytdProd:294024, patientCount:192, prodPerPatient:897 },
    { name:'Chadwick, Evan', locationCode:'LKW', grossProd:110447,collections:38055,collRate:34.5, prodPerDay:5522, daysWorked:20, ytdProd:1148160, patientCount:650, prodPerPatient:170 },
    { name:'Osbourne, Brian', locationCode:'OSB', grossProd:109741,collections:55120,collRate:50.2, prodPerDay:5487, daysWorked:20, ytdProd:1291958, patientCount:691, prodPerPatient:159, isOSB:true },
    { name:'Walters, Carrie', locationCode:'LKW', grossProd:107389,collections:71971,collRate:67.0, prodPerDay:5369, daysWorked:20, ytdProd:1260194, patientCount:619, prodPerPatient:173 },
    { name:'Werner, Andrew', locationCode:'OSB', grossProd:93558,collections:43509,collRate:46.5, prodPerDay:4678, daysWorked:20, ytdProd:369449, patientCount:428, prodPerPatient:219, isOSB:true },
    { name:'Decker Haycraft, Kara', locationCode:'LT', grossProd:88609,collections:33763,collRate:38.1, prodPerDay:4430, daysWorked:20, ytdProd:868781, patientCount:395, prodPerPatient:224 },
    { name:'Cottrell, Caitlin', locationCode:'HNS', grossProd:85608,collections:23690,collRate:27.7, prodPerDay:4280, daysWorked:20, ytdProd:85608, patientCount:101, prodPerPatient:848 },
    { name:'Bone, Victoria', locationCode:'PR', grossProd:81794,collections:40518,collRate:49.5, prodPerDay:4090, daysWorked:20, ytdProd:487607, patientCount:146, prodPerPatient:560 },
    { name:'Gleason, Robert', locationCode:'HNR', grossProd:80646,collections:50484,collRate:62.6, prodPerDay:4032, daysWorked:20, ytdProd:800610, patientCount:360, prodPerPatient:224 },
    { name:'Charek, Benjamin', locationCode:'LKW', grossProd:76664,collections:20809,collRate:27.1, prodPerDay:3833, daysWorked:20, ytdProd:76664, patientCount:275, prodPerPatient:279 },
    { name:'Morgan, Kennedy', locationCode:'PB', grossProd:71970,collections:29023,collRate:40.3, prodPerDay:3598, daysWorked:20, ytdProd:464517, patientCount:259, prodPerPatient:278 },
    { name:'Skaggs, Ernest', locationCode:'HNR', grossProd:54509,collections:78145,collRate:143.4, prodPerDay:2725, daysWorked:20, ytdProd:888314, patientCount:299, prodPerPatient:182 },
    { name:'Harvey, Mark', locationCode:'LKW', grossProd:11665,collections:5658,collRate:48.5, prodPerDay:583, daysWorked:20, ytdProd:66585, patientCount:280, prodPerPatient:42 },
    { name:'King, Susan', locationCode:'HNK', grossProd:7888,collections:23296,collRate:295.3, prodPerDay:394, daysWorked:20, ytdProd:336053, patientCount:170, prodPerPatient:46 },
    { name:'Ballard, Erin', locationCode:'PB', grossProd:36,collections:966,collRate:2683.3, prodPerDay:2, daysWorked:20, ytdProd:1522183, patientCount:121, prodPerPatient:0 },
  ],

  hygienists: [
    { name:'Keehan, Joshua', locationCode:'PB', grossProd:48057,adjProd:26433,collections:19100,collRate:39.7, hoursWorked:115.02,prodPerHr:230, recareRate:0, patientCount:264, prodPerPatient:182 },
    { name:'Jones, Chad', locationCode:'PR', grossProd:39629,adjProd:17574,collections:16098,collRate:40.6, hoursWorked:131.98,prodPerHr:133, recareRate:0, patientCount:283, prodPerPatient:140 },
    { name:'Clemons, Hannah', locationCode:'HNS', grossProd:35127,adjProd:15710,collections:10990,collRate:31.3, hoursWorked:157.34,prodPerHr:100, recareRate:0, patientCount:98, prodPerPatient:358 },
    { name:'Burton, Leslie', locationCode:'OSB', grossProd:26386,adjProd:18832,collections:6183,collRate:23.4, hoursWorked:134.15,prodPerHr:140, recareRate:0, patientCount:106, prodPerPatient:249, isOSB:true },
    { name:'Logsdon, Megan', locationCode:'HNS', grossProd:22484,adjProd:9964,collections:9211,collRate:41.0, hoursWorked:144.9,prodPerHr:69, recareRate:0, patientCount:148, prodPerPatient:152 },
    { name:'Drake, Berlyn', locationCode:'LKW', grossProd:21483,adjProd:13082,collections:8363,collRate:38.9, hoursWorked:125.32,prodPerHr:104, recareRate:0, patientCount:143, prodPerPatient:150 },
    { name:'Haydon, Kelsey', locationCode:'OSB', grossProd:21357,adjProd:10057,collections:9580,collRate:44.9, hoursWorked:122.77,prodPerHr:82, recareRate:0, patientCount:152, prodPerPatient:141, isOSB:true },
    { name:'Howell, Dana', locationCode:'LT', grossProd:21171,adjProd:14216,collections:8450,collRate:39.9, hoursWorked:156.08,prodPerHr:91, recareRate:0, patientCount:184, prodPerPatient:115 },
    { name:'Morris, Amber', locationCode:'HNR', grossProd:19796,adjProd:8582,collections:14902,collRate:75.3, hoursWorked:150.19,prodPerHr:57, recareRate:0, patientCount:227, prodPerPatient:87 },
    { name:'Woosley, Emily', locationCode:'LKW', grossProd:18975,adjProd:10872,collections:12513,collRate:65.9, hoursWorked:130.64,prodPerHr:83, recareRate:0, patientCount:188, prodPerPatient:101 },
    { name:'Culver, Angela', locationCode:'OSB', grossProd:18742,adjProd:10403,collections:7733,collRate:41.3, hoursWorked:112.52,prodPerHr:92, recareRate:0, patientCount:135, prodPerPatient:139, isOSB:true },
    { name:'Blandford, Cassi', locationCode:'LT', grossProd:18611,adjProd:12380,collections:5877,collRate:31.6, hoursWorked:147.19,prodPerHr:84, recareRate:0, patientCount:172, prodPerPatient:108 },
    { name:'Kimble, Cheryl', locationCode:'LKW', grossProd:18382,adjProd:9288,collections:10514,collRate:57.2, hoursWorked:127.25,prodPerHr:73, recareRate:0, patientCount:178, prodPerPatient:103 },
    { name:'Lynch, Cassie', locationCode:'HNR', grossProd:18170,adjProd:7494,collections:13964,collRate:76.9, hoursWorked:126.25,prodPerHr:59, recareRate:0, patientCount:174, prodPerPatient:104 },
    { name:'Ulrich, Leigh', locationCode:'OSB', grossProd:17667,adjProd:8501,collections:6868,collRate:38.9, hoursWorked:108.4,prodPerHr:78, recareRate:0, patientCount:131, prodPerPatient:135, isOSB:true },
    { name:'Yates, Jaclyn', locationCode:'OSB', grossProd:17651,adjProd:9673,collections:7634,collRate:43.2, hoursWorked:115.89,prodPerHr:83, recareRate:0, patientCount:146, prodPerPatient:121, isOSB:true },
    { name:'Miller, Jenna', locationCode:'LKW', grossProd:17467,adjProd:7075,collections:9941,collRate:56.9, hoursWorked:83.31,prodPerHr:85, recareRate:0, patientCount:174, prodPerPatient:100 },
    { name:'Miller, Taylor', locationCode:'HNK', grossProd:16718,adjProd:4759,collections:8578,collRate:51.3, hoursWorked:127.87,prodPerHr:37, recareRate:0, patientCount:179, prodPerPatient:93 },
    { name:'Ferguson, Amie', locationCode:'LKW', grossProd:16707,adjProd:6679,collections:9068,collRate:54.3, hoursWorked:103.49,prodPerHr:65, recareRate:0, patientCount:141, prodPerPatient:118 },
    { name:'Kittle, Jolena', locationCode:'LT', grossProd:16305,adjProd:13982,collections:2718,collRate:16.7, hoursWorked:107.45,prodPerHr:130, recareRate:0, patientCount:110, prodPerPatient:148 },
    { name:'Berry, Tasha', locationCode:'LKW', grossProd:15579,adjProd:7599,collections:9555,collRate:61.3, hoursWorked:119.12,prodPerHr:64, recareRate:0, patientCount:189, prodPerPatient:82 },
    { name:'Charek, Caleigh', locationCode:'HNK', grossProd:14574,adjProd:13018,collections:1147,collRate:7.9, hoursWorked:96.48,prodPerHr:135, recareRate:0, patientCount:67, prodPerPatient:218 },
    { name:'Payne, McKay', locationCode:'LKW', grossProd:14115,adjProd:7302,collections:7727,collRate:54.7, hoursWorked:103.41,prodPerHr:71, recareRate:0, patientCount:144, prodPerPatient:98 },
    { name:'Harned, Stacy', locationCode:'LT', grossProd:10071,adjProd:5985,collections:4453,collRate:44.2, hoursWorked:79.36,prodPerHr:75, recareRate:0, patientCount:102, prodPerPatient:99 },
    { name:'Smith, Jessica', locationCode:'OSB', grossProd:8883,adjProd:3608,collections:4805,collRate:54.1, hoursWorked:61.44,prodPerHr:59, recareRate:0, patientCount:76, prodPerPatient:117, isOSB:true },
    { name:'Vowels, Susan', locationCode:'LKW', grossProd:8423,adjProd:4175,collections:5593,collRate:66.4, hoursWorked:66.2,prodPerHr:63, recareRate:0, patientCount:90, prodPerPatient:94 },
    { name:'Spencer, Rachel', locationCode:'HNR', grossProd:8183,adjProd:5649,collections:3254,collRate:39.8, hoursWorked:54.07,prodPerHr:104, recareRate:0, patientCount:54, prodPerPatient:152 },
    { name:'Youart, Britney', locationCode:'LT', grossProd:7491,adjProd:4973,collections:3538,collRate:47.2, hoursWorked:51.59,prodPerHr:96, recareRate:0, patientCount:63, prodPerPatient:119 },
    { name:'Buzick, Rebecca', locationCode:'LT', grossProd:7019,adjProd:3646,collections:3524,collRate:50.2, hoursWorked:53.54,prodPerHr:68, recareRate:0, patientCount:68, prodPerPatient:103 },
    { name:'Greenwell, Denise', locationCode:'OSB', grossProd:4475,adjProd:3018,collections:4353,collRate:97.3, hoursWorked:25.54,prodPerHr:118, recareRate:0, patientCount:38, prodPerPatient:118, isOSB:true },
    { name:'Murphy, Sherry', locationCode:'LKW', grossProd:4032,adjProd:1643,collections:2594,collRate:64.3, hoursWorked:33.38,prodPerHr:49, recareRate:0, patientCount:55, prodPerPatient:73 },
    { name:'Decker, Heather', locationCode:'HNK', grossProd:2852,adjProd:490,collections:1734,collRate:60.8, hoursWorked:12.66,prodPerHr:39, recareRate:0, patientCount:30, prodPerPatient:95 },
    { name:'Bewley, Emma', locationCode:'LKW', grossProd:2771,adjProd:1070,collections:1766,collRate:63.7, hoursWorked:28.5,prodPerHr:38, recareRate:0, patientCount:32, prodPerPatient:87 },
    { name:'Wright, Chelsea', locationCode:'LKW', grossProd:2564,adjProd:1630,collections:826,collRate:32.2, hoursWorked:151.83,prodPerHr:11, recareRate:0, patientCount:25, prodPerPatient:103 },
  ],

  phones: [
    { code:'LKW', totalCalls:1218, answered:958, missed:260, answerRate:79, estMissedRevenue:0 },
    { code:'LT', totalCalls:613, answered:471, missed:142, answerRate:77, estMissedRevenue:0 },
    { code:'HNR', totalCalls:647, answered:501, missed:146, answerRate:77, estMissedRevenue:0 },
    { code:'HNS', totalCalls:567, answered:380, missed:187, answerRate:67, estMissedRevenue:0 },
    { code:'HNK', totalCalls:518, answered:386, missed:132, answerRate:75, estMissedRevenue:0 },
    { code:'PB', totalCalls:955, answered:717, missed:238, answerRate:75, estMissedRevenue:0 },
    { code:'PR', totalCalls:850, answered:645, missed:205, answerRate:76, estMissedRevenue:0 },
    { code:'OSB', totalCalls:756, answered:531, missed:225, answerRate:70, estMissedRevenue:0 },
  ],

  ar: {
    asOf: '12/31/2026',
    healthScore: 66,
    total: 1980296,
    buckets: { d0_30: 1303655, d31_60: 269459, d61_90: 134161, d90plus: 520051 },
    pcts:    { d0_30: 58.53, d31_60: 12.1, d61_90: 6.02, d90plus: 23.35 },
    arToProdRatio: 0.67,
    locations: [
      { code:'LKW', total:543051, d0_30:331504, d31_60:87816, d61_90:52431, d90plus:171348, pct0_30:51.55, pct31_60:13.66, pct61_90:8.15, pct90plus:26.64, insuranceAR:152348, patientAR:490751, patientPct:76, arToProd:0.74, status:'watch' },
      { code:'LT', total:270446, d0_30:231251, d31_60:26507, d61_90:9431, d90plus:26621, pct0_30:78.71, pct31_60:9.02, pct61_90:3.21, pct90plus:9.06, insuranceAR:117808, patientAR:176002, patientPct:60, arToProd:1.0, status:'good' },
      { code:'HNR', total:220406, d0_30:105554, d31_60:42471, d61_90:10572, d90plus:89884, pct0_30:42.48, pct31_60:17.09, pct61_90:4.25, pct90plus:36.17, insuranceAR:103937, patientAR:144544, patientPct:58, arToProd:1.13, status:'needs_work' },
      { code:'HNS', total:122903, d0_30:95281, d31_60:11558, d61_90:3945, d90plus:17142, pct0_30:74.48, pct31_60:9.03, pct61_90:3.08, pct90plus:13.4, insuranceAR:50433, patientAR:77492, patientPct:61, arToProd:0.55, status:'good' },
      { code:'HNK', total:224413, d0_30:113318, d31_60:29235, d61_90:20590, d90plus:73702, pct0_30:47.84, pct31_60:12.34, pct61_90:8.69, pct90plus:31.12, insuranceAR:94915, patientAR:141930, patientPct:60, arToProd:2.09, status:'needs_work' },
      { code:'PB', total:227556, d0_30:183718, d31_60:23812, d61_90:13446, d90plus:50695, pct0_30:67.63, pct31_60:8.77, pct61_90:4.95, pct90plus:18.66, insuranceAR:82826, patientAR:188845, patientPct:70, arToProd:0.46, status:'good' },
      { code:'PR', total:141911, d0_30:95099, d31_60:7748, d61_90:3651, d90plus:37202, pct0_30:66.18, pct31_60:5.39, pct61_90:2.54, pct90plus:25.89, insuranceAR:51272, patientAR:92428, patientPct:64, arToProd:0.35, status:'good' },
      { code:'OSB', total:229611, d0_30:147929, d31_60:40313, d61_90:20095, d90plus:53458, pct0_30:56.51, pct31_60:15.4, pct61_90:7.68, pct90plus:20.42, insuranceAR:88768, patientAR:173027, patientPct:66, arToProd:0.74, status:'watch', isOSB:true },
    ],
  },
}

export const SCHEDULE_DATA = {
  asOf: 'December 31, 2026',

  remainingThisMonth: {
    daysRemaining:  0,
    scheduledTotal: 0,
    mtdGross:       3133283,
    monthlyGoal:    3237500,
    locations: [
      { code:'LKW', name:'H&N Lakewood', dentist:0, hygiene:0, total:0, mtdGross:868653, isOSB:false },
      { code:'PB', name:'Proctor Bardstown', dentist:0, hygiene:0, total:0, mtdGross:523616, isOSB:false },
      { code:'PR', name:'Proctor Radcliff', dentist:0, hygiene:0, total:0, mtdGross:360525, isOSB:false },
      { code:'LT', name:'H&N Lincoln Trail', dentist:0, hygiene:0, total:0, mtdGross:386913, isOSB:false },
      { code:'HNS', name:'H&N Shepherdsville', dentist:0, hygiene:0, total:0, mtdGross:341553, isOSB:false },
      { code:'HNR', name:'H&N Radcliff', dentist:0, hygiene:0, total:0, mtdGross:188306, isOSB:false },
      { code:'OSB', name:'Osbourne Family', dentist:0, hygiene:0, total:0, mtdGross:325050, isOSB:true  },
      { code:'HNK', name:'H&N King', dentist:0, hygiene:0, total:0, mtdGross:138667, isOSB:false },
    ],
  },

  // ── Future Months — Scheduled Production by Month (19), Nov 8 pull (whole-month scheduled gross by location) — CARRIED ──
  //    approxBizDays are estimates (Dec holiday closures / Jan New Year+MLK / Feb Presidents Day assumed).
  futureMonths: [
    {
      month: 'Dec 2026',
      key: 'dec-2026',
      monthlyGoal:    3237500,
      approxBizDays:  21,
      scheduledTotal: 957252,
      earlySchedulingNote: 'Next month — bookings filling; open chair time remains',
      locations: [
        { code:'LKW', name:'H&N Lakewood',       total:269468, isOSB:false },
        { code:'PR',  name:'Proctor Radcliff',   total:255121, isOSB:false },
        { code:'PB',  name:'Proctor Bardstown',  total:129229, isOSB:false },
        { code:'LT',  name:'H&N Lincoln Trail',  total:87719,  isOSB:false },
        { code:'OSB', name:'Osbourne Family',    total:83676,  isOSB:true  },
        { code:'HNS', name:'H&N Shepherdsville', total:46560,  isOSB:false },
        { code:'HNR', name:'H&N Radcliff',       total:45990,  isOSB:false },
        { code:'HNK', name:'H&N King',           total:39489,  isOSB:false },
      ],
    },
    {
      month: 'Jan 2027',
      key: 'jan-2027',
      monthlyGoal:    3237500,
      approxBizDays:  20,
      scheduledTotal: 645485,
      earlySchedulingNote: 'T-55 days — early bookings filling',
      locations: [
        { code:'LKW', name:'H&N Lakewood',       total:257816, isOSB:false },
        { code:'PR',  name:'Proctor Radcliff',   total:84085,  isOSB:false },
        { code:'OSB', name:'Osbourne Family',    total:82095,  isOSB:true  },
        { code:'LT',  name:'H&N Lincoln Trail',  total:59059,  isOSB:false },
        { code:'HNS', name:'H&N Shepherdsville', total:49649,  isOSB:false },
        { code:'PB',  name:'Proctor Bardstown',  total:49294,  isOSB:false },
        { code:'HNR', name:'H&N Radcliff',       total:41957,  isOSB:false },
        { code:'HNK', name:'H&N King',           total:21530,  isOSB:false },
      ],
    },
    {
      month: 'Feb 2027',
      key: 'feb-2027',
      monthlyGoal:    3237500,
      approxBizDays:  19,
      scheduledTotal: 349305,
      earlySchedulingNote: 'T-85 days — earliest bookings only',
      locations: [
        { code:'LKW', name:'H&N Lakewood',       total:133007, isOSB:false },
        { code:'OSB', name:'Osbourne Family',    total:60386,  isOSB:true  },
        { code:'LT',  name:'H&N Lincoln Trail',  total:51537,  isOSB:false },
        { code:'HNR', name:'H&N Radcliff',       total:34986,  isOSB:false },
        { code:'PR',  name:'Proctor Radcliff',   total:25084,  isOSB:false },
        { code:'PB',  name:'Proctor Bardstown',  total:18231,  isOSB:false },
        { code:'HNS', name:'H&N Shepherdsville', total:13076,  isOSB:false },
        { code:'HNK', name:'H&N King',           total:12998,  isOSB:false },
      ],
    },
  ],

  providerSchedule: [
    { name:'Nichols, Christopher',       specialty:'Dentist',    locationCode:'LKW', isOSB:false, months:{ Dec:127488, Jan:128843, Feb:25892 } },
    { name:"Weathers, L'Cris",           specialty:'Dentist',    locationCode:'PR', isOSB:false, months:{ Dec:111783, Jan:7071, Feb:205 } },
    { name:'Proctor, Sarah',             specialty:'Dentist',    locationCode:'PB', isOSB:false, months:{ Dec:69700, Jan:21172, Feb:7303 } },
    { name:'Ballard, Erin',              specialty:'Dentist',    locationCode:'PB', isOSB:false, months:{ Dec:2468, Jan:1374, Feb:0 } },
    { name:'Connolly, Noah',             specialty:'Dentist',    locationCode:'HNS', isOSB:false, months:{ Dec:33040, Jan:33440, Feb:11656 } },
    { name:'Nichols, Patrick',           specialty:'Dentist',    locationCode:'LT', isOSB:false, months:{ Dec:16196, Jan:6102, Feb:6078 } },
    { name:'Walters, Carrie',            specialty:'Dentist',    locationCode:'LKW', isOSB:false, months:{ Dec:3123, Jan:5611, Feb:1346 } },
    { name:'Skaggs, Ernest',             specialty:'Dentist',    locationCode:'HNR', isOSB:false, months:{ Dec:6895, Jan:1376, Feb:61 } },
    { name:'Osbourne, Brian',            specialty:'Dentist',    locationCode:'OSB', isOSB:true , months:{ Dec:13524, Jan:27831, Feb:33011 } },
    { name:'Gleason, Robert',            specialty:'Dentist',    locationCode:'HNR', isOSB:false, months:{ Dec:1833, Jan:1174, Feb:252 } },
    { name:'Chadwick, Evan',             specialty:'Dentist',    locationCode:'LKW', isOSB:false, months:{ Dec:4479, Jan:9629, Feb:0 } },
    { name:'Decker Haycraft, Kara',      specialty:'Dentist',    locationCode:'LT', isOSB:false, months:{ Dec:7367, Jan:104, Feb:204 } },
    { name:'King, Susan',                specialty:'Dentist',    locationCode:'HNK', isOSB:false, months:{ Dec:5003, Jan:5187, Feb:787 } },
    { name:'Harvey, Mark',               specialty:'Dentist',    locationCode:'LKW', isOSB:false, months:{ Dec:0, Jan:164, Feb:0 } },
    { name:'Morgan, Kennedy',            specialty:'Dentist',    locationCode:'PB', isOSB:false, months:{ Dec:19218, Jan:9453, Feb:4469 } },
    { name:'Bone, Victoria',             specialty:'Dentist',    locationCode:'PR', isOSB:false, months:{ Dec:73858, Jan:24003, Feb:1992 } },
    { name:'Vong, Harrison',             specialty:'Dentist',    locationCode:'PB', isOSB:false, months:{ Dec:1287, Jan:0, Feb:0 } },
    { name:'Berry, Tasha',               specialty:'Hygienist',  locationCode:'LKW', isOSB:false, months:{ Dec:15499, Jan:15034, Feb:17145 } },
    { name:'Bewley, Emma',               specialty:'Hygienist',  locationCode:'LKW', isOSB:false, months:{ Dec:0, Jan:0, Feb:226 } },
    { name:'Blandford, Cassi',           specialty:'Hygienist',  locationCode:'LT', isOSB:false, months:{ Dec:19960, Jan:15619, Feb:11841 } },
    { name:'Buzick, Rebecca',            specialty:'Hygienist',  locationCode:'LT', isOSB:false, months:{ Dec:8450, Jan:4463, Feb:3734 } },
    { name:'Harned, Stacy',              specialty:'Hygienist',  locationCode:'LT', isOSB:false, months:{ Dec:9673, Jan:9502, Feb:8359 } },
    { name:'Howell, Dana',               specialty:'Hygienist',  locationCode:'LT', isOSB:false, months:{ Dec:18959, Jan:11753, Feb:13954 } },
    { name:'Jones, Chad',                specialty:'Hygienist',  locationCode:'PR', isOSB:false, months:{ Dec:61170, Jan:52956, Feb:22644 } },
    { name:'Keehan, Joshua',             specialty:'Hygienist',  locationCode:'PB', isOSB:false, months:{ Dec:39476, Jan:15982, Feb:6366 } },
    { name:'Kimble, Cheryl',             specialty:'Hygienist',  locationCode:'LKW', isOSB:false, months:{ Dec:17246, Jan:14370, Feb:16812 } },
    { name:'Kittle, Jolena',             specialty:'Hygienist',  locationCode:'LT', isOSB:false, months:{ Dec:10557, Jan:8310, Feb:5627 } },
    { name:'Logsdon, Megan',             specialty:'Hygienist',  locationCode:'HNS', isOSB:false, months:{ Dec:6916, Jan:4290, Feb:730 } },
    { name:'Lynch, Cassie',              specialty:'Hygienist',  locationCode:'HNR', isOSB:false, months:{ Dec:16307, Jan:17959, Feb:18684 } },
    { name:'Miller, Jenna',              specialty:'Hygienist',  locationCode:'LKW', isOSB:false, months:{ Dec:21901, Jan:28137, Feb:19390 } },
    { name:'Miller, Taylor',             specialty:'Hygienist',  locationCode:'HNK', isOSB:false, months:{ Dec:15318, Jan:13493, Feb:10260 } },
    { name:'Decker, Heather',            specialty:'Hygienist',  locationCode:'HNK', isOSB:false, months:{ Dec:3126, Jan:1072, Feb:1559 } },
    { name:'Morris, Amber',              specialty:'Hygienist',  locationCode:'HNR', isOSB:false, months:{ Dec:19533, Jan:21374, Feb:15478 } },
    { name:'Murphy, Sherry',             specialty:'Hygienist',  locationCode:'LKW', isOSB:false, months:{ Dec:0, Jan:0, Feb:137 } },
    { name:'Payne, McKay',               specialty:'Hygienist',  locationCode:'LKW', isOSB:false, months:{ Dec:14725, Jan:13811, Feb:12037 } },
    { name:'Drake, Berlyn',              specialty:'Hygienist',  locationCode:'LKW', isOSB:false, months:{ Dec:15931, Jan:4017, Feb:5570 } },
    { name:'Vowels, Susan',              specialty:'Hygienist',  locationCode:'LKW', isOSB:false, months:{ Dec:8763, Jan:8183, Feb:7963 } },
    { name:'Woosley, Emily',             specialty:'Hygienist',  locationCode:'LKW', isOSB:false, months:{ Dec:18298, Jan:17836, Feb:17118 } },
    { name:'Wright, Chelsea',            specialty:'Hygienist',  locationCode:'LKW', isOSB:false, months:{ Dec:5098, Jan:2503, Feb:952 } },
    { name:'Youart, Britney',            specialty:'Hygienist',  locationCode:'LT', isOSB:false, months:{ Dec:4547, Jan:3669, Feb:1943 } },
    { name:'Culver, Angela',             specialty:'Hygienist',  locationCode:'OSB', isOSB:true , months:{ Dec:14416, Jan:9847, Feb:2865 } },
    { name:'Greenwell, Denise',          specialty:'Hygienist',  locationCode:'OSB', isOSB:true , months:{ Dec:2281, Jan:2169, Feb:1295 } },
    { name:'Haydon, Kelsey',             specialty:'Hygienist',  locationCode:'OSB', isOSB:true , months:{ Dec:13672, Jan:14316, Feb:11327 } },
    { name:'Smith, Jessica',             specialty:'Hygienist',  locationCode:'OSB', isOSB:true , months:{ Dec:5266, Jan:6340, Feb:1950 } },
    { name:'Ulrich, Leigh',              specialty:'Hygienist',  locationCode:'OSB', isOSB:true , months:{ Dec:14666, Jan:12503, Feb:7880 } },
    { name:'Yates, Jaclyn',              specialty:'Hygienist',  locationCode:'OSB', isOSB:true , months:{ Dec:12633, Jan:8940, Feb:1821 } },
  ],
}

// ─── DAILY LEADERBOARD — November MTD gross (no single-day baseline yet at BD20) ──
export const DAILY_LEADERBOARD = {
  date:      'December (thru 12/31)',
  dateShort: 'Dec MTD',
  doctors: [
    { name:'Nichols, Christopher', locationCode:'LKW', dailyProd:512555 },
    { name:"Weathers, L'Cris", locationCode:'PR', dailyProd:239082 },
    { name:'Proctor, Sarah', locationCode:'PB', dailyProd:230560 },
    { name:'Nichols, Patrick', locationCode:'LT', dailyProd:215320 },
    { name:'Connolly, Noah', locationCode:'HNS', dailyProd:197336 },
    { name:'Vong, Harrison', locationCode:'PB', dailyProd:172278 },
    { name:'Chadwick, Evan', locationCode:'LKW', dailyProd:110447 },
    { name:'Osbourne, Brian', locationCode:'OSB', dailyProd:109741 },
    { name:'Walters, Carrie', locationCode:'LKW', dailyProd:107389 },
    { name:'Werner, Andrew', locationCode:'OSB', dailyProd:93558 },
    { name:'Decker Haycraft, Kara', locationCode:'LT', dailyProd:88609 },
    { name:'Cottrell, Caitlin', locationCode:'HNS', dailyProd:85608 },
    { name:'Bone, Victoria', locationCode:'PR', dailyProd:81794 },
    { name:'Gleason, Robert', locationCode:'HNR', dailyProd:80646 },
    { name:'Charek, Benjamin', locationCode:'LKW', dailyProd:76664 },
    { name:'Morgan, Kennedy', locationCode:'PB', dailyProd:71970 },
    { name:'Skaggs, Ernest', locationCode:'HNR', dailyProd:54509 },
    { name:'Harvey, Mark', locationCode:'LKW', dailyProd:11665 },
    { name:'King, Susan', locationCode:'HNK', dailyProd:7888 },
    { name:'Ballard, Erin', locationCode:'PB', dailyProd:36 },
  ],
  hygienists: [
    { name:'Keehan, Joshua', locationCode:'PB', dailyProd:48057 },
    { name:'Jones, Chad', locationCode:'PR', dailyProd:39629 },
    { name:'Clemons, Hannah', locationCode:'HNS', dailyProd:35127 },
    { name:'Burton, Leslie', locationCode:'OSB', dailyProd:26386 },
    { name:'Logsdon, Megan', locationCode:'HNS', dailyProd:22484 },
    { name:'Drake, Berlyn', locationCode:'LKW', dailyProd:21483 },
    { name:'Haydon, Kelsey', locationCode:'OSB', dailyProd:21357 },
    { name:'Howell, Dana', locationCode:'LT', dailyProd:21171 },
    { name:'Morris, Amber', locationCode:'HNR', dailyProd:19796 },
    { name:'Woosley, Emily', locationCode:'LKW', dailyProd:18975 },
    { name:'Culver, Angela', locationCode:'OSB', dailyProd:18742 },
    { name:'Blandford, Cassi', locationCode:'LT', dailyProd:18611 },
    { name:'Kimble, Cheryl', locationCode:'LKW', dailyProd:18382 },
    { name:'Lynch, Cassie', locationCode:'HNR', dailyProd:18170 },
    { name:'Ulrich, Leigh', locationCode:'OSB', dailyProd:17667 },
    { name:'Yates, Jaclyn', locationCode:'OSB', dailyProd:17651 },
    { name:'Miller, Jenna', locationCode:'LKW', dailyProd:17467 },
    { name:'Miller, Taylor', locationCode:'HNK', dailyProd:16718 },
    { name:'Ferguson, Amie', locationCode:'LKW', dailyProd:16707 },
    { name:'Kittle, Jolena', locationCode:'LT', dailyProd:16305 },
    { name:'Berry, Tasha', locationCode:'LKW', dailyProd:15579 },
    { name:'Charek, Caleigh', locationCode:'HNK', dailyProd:14574 },
    { name:'Payne, McKay', locationCode:'LKW', dailyProd:14115 },
    { name:'Harned, Stacy', locationCode:'LT', dailyProd:10071 },
    { name:'Smith, Jessica', locationCode:'OSB', dailyProd:8883 },
    { name:'Vowels, Susan', locationCode:'LKW', dailyProd:8423 },
    { name:'Spencer, Rachel', locationCode:'HNR', dailyProd:8183 },
    { name:'Youart, Britney', locationCode:'LT', dailyProd:7491 },
    { name:'Buzick, Rebecca', locationCode:'LT', dailyProd:7019 },
    { name:'Greenwell, Denise', locationCode:'OSB', dailyProd:4475 },
    { name:'Murphy, Sherry', locationCode:'LKW', dailyProd:4032 },
    { name:'Decker, Heather', locationCode:'HNK', dailyProd:2852 },
    { name:'Bewley, Emma', locationCode:'LKW', dailyProd:2771 },
    { name:'Wright, Chelsea', locationCode:'LKW', dailyProd:2564 },
  ],
}

export const REMAINING_SCHEDULE_BY_PROVIDER: Record<string, number> = {

}
