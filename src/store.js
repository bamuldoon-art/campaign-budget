const DEFAULT_CATS = [
  { name: 'Personnel',   color: '#0d1b2a' },
  { name: 'Field',       color: '#c0392b' },
  { name: 'Mail',        color: '#2980b9' },
  { name: 'Digital',     color: '#7d3c98' },
  { name: 'Fundraising', color: '#d4a017' },
  { name: 'Compliance',  color: '#27ae60' },
  { name: 'Admin',       color: '#717d7e' },
];

const DEFAULT_STATE = {
  settings: {
    name: 'Paulino for State Representative',
    cpfid: '',
    primaryDate: '2026-09-15',
    treasurer: '',
    totalBudget: 54500,
    openingBalance: 0,
  },
  categories: DEFAULT_CATS,
  budget: {
    Personnel: 28000, Field: 6200, Mail: 15000,
    Digital: 3400, Fundraising: 1300, Compliance: 850, Admin: 2300,
  },
  expenses: [
    { id:1, date:'2026-04-08', vendor:'VAN / VoteBuilder', desc:'Annual access fee', cat:'Field', amount:600, status:'Paid', payment:'ACH', ref:'', splits:[] },
    { id:2, date:'2026-04-10', vendor:'Maria Santos', desc:'Campaign Manager — April', cat:'Personnel', amount:2500, status:'Paid', payment:'Check', ref:'1001', splits:[] },
    { id:3, date:'2026-04-15', vendor:'USPS', desc:'Postage deposit — mail piece 1', cat:'Mail', amount:1200, status:'Paid', payment:'Check', ref:'1002', splits:[] },
    { id:4, date:'2026-04-22', vendor:'Lawrence Print Co.', desc:'Walk literature 5,000 pcs', cat:'Field', amount:1100, status:'Paid', payment:'Check', ref:'1003', splits:[] },
    { id:5, date:'2026-05-01', vendor:'Maria Santos', desc:'Campaign Manager — May', cat:'Personnel', amount:2500, status:'Paid', payment:'Check', ref:'1004', splits:[] },
    { id:6, date:'2026-05-08', vendor:'Meta Platforms', desc:'Facebook & Instagram ads', cat:'Digital', amount:800, status:'Paid', payment:'Credit Card', ref:'', splits:[] },
    { id:7, date:'2026-05-12', vendor:'Erikson Communication Group', desc:'Data/targeting consulting', cat:'Personnel', amount:2750, status:'Paid', payment:'Check', ref:'1005', splits:[] },
    { id:8, date:'2026-05-20', vendor:'Canvassing staff (2)', desc:'Weekend canvass — Methuen', cat:'Field', amount:480, status:'Paid', payment:'Check', ref:'1006', splits:[] },
    { id:9, date:'2026-06-01', vendor:'Maria Santos', desc:'Campaign Manager — June', cat:'Personnel', amount:2500, status:'Due', payment:'Check', ref:'', splits:[] },
    { id:10, date:'2026-06-10', vendor:'SmithPrint Design', desc:'Mail piece 1 design + print', cat:'Mail', amount:3500, status:'Due', payment:'Check', ref:'', splits:[] },
    { id:11, date:'2026-07-15', vendor:'SmithPrint Design', desc:'Mail piece 2 design + print', cat:'Mail', amount:3500, status:'Planned', payment:'Check', ref:'', splits:[] },
    { id:12, date:'2026-08-01', vendor:'ThruText Platform', desc:'Text banking — Phase 3', cat:'Field', amount:500, status:'Planned', payment:'ACH', ref:'', splits:[] },
    { id:13, date:'2026-09-07', vendor:'SmithPrint Design', desc:'Mail piece 3 GOTV', cat:'Mail', amount:3000, status:'Planned', payment:'Check', ref:'', splits:[] },
  ],
  income: [
    { id:1, date:'2026-04-05', source:'Francisco Paulino', type:'Loan from Candidate', method:'Check', amount:5000, notes:'Initial campaign fund' },
    { id:2, date:'2026-04-12', source:'Community Fundraiser — Lawrence', type:'Fundraising Event', method:'Cash', amount:2200, notes:'April kickoff event' },
    { id:3, date:'2026-04-18', source:'ActBlue — April', type:'Small Dollar / Online', method:'ActBlue / Online', amount:847, notes:'April online total' },
    { id:4, date:'2026-05-05', source:'Individual contributions', type:'Individual Contribution', method:'Check', amount:3400, notes:'May checks batch' },
    { id:5, date:'2026-05-20', source:'ActBlue — May', type:'Small Dollar / Online', method:'ActBlue / Online', amount:612, notes:'May online total' },
  ],
  nextEid: 14,
  nextIid: 6,
};

const STORAGE_KEY = 'campaign_budget_v1';

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      // migrate: add categories if missing
      if (!parsed.categories) parsed.categories = DEFAULT_CATS;
      return parsed;
    }
  } catch {}
  return DEFAULT_STATE;
}

export function saveState(state) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
}

// derive CATS and CAT_COLOR dynamically from state.categories
export const getCats = (categories) => categories.map(c => c.name);
export const getCatColor = (categories) => Object.fromEntries(categories.map(c => [c.name, c.color]));

// Keep these as fallback constants for components that haven't been updated yet
export const CATS = DEFAULT_CATS.map(c => c.name);
export const CAT_COLOR = Object.fromEntries(DEFAULT_CATS.map(c => [c.name, c.color]));

export const MONTHS_FULL = ['January','February','March','April','May','June','July','August','September','October','November','December'];

export const fmt = v => '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits:2, maximumFractionDigits:2 });
export const fmtK = v => v >= 1000 ? '$' + (Math.round(v/100)/10) + 'k' : fmt(v);
export const pct = (a,b) => b ? Math.min(100, Math.round(a/b*100)) : 0;
export const today = () => new Date().toISOString().split('T')[0];

export const sumExp = (expenses, cat, status) =>
  expenses.filter(e => (!cat || e.cat === cat) && (!status || e.status === status))
          .reduce((s,e) => s + e.amount, 0);

export const sumInc = income => income.reduce((s,r) => s + r.amount, 0);

export const cashOnHand = (state) =>
  (state.settings.openingBalance||0) + sumInc(state.income) - sumExp(state.expenses, null, 'Paid');

export const pillClass = s => ({
  Paid:'paid', Due:'due', Overdue:'overdue', Planned:'planned'
}[s] || 'planned');

export const PRESET_COLORS = [
  '#0d1b2a','#c0392b','#2980b9','#7d3c98','#d4a017',
  '#27ae60','#717d7e','#e67e22','#16a085','#8e44ad',
  '#2c3e50','#c0392b','#1abc9c','#f39c12','#d35400',
];
