import { useState, useMemo } from 'react';
import { BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { fmt, fmtK, sumExp, getCats, getCatColor } from './store';
import { Card, CardHeader, Btn, FieldLabel, Alert } from './components';
import './budgetbymonth.css';

const CAMPAIGN_MONTHS = [
  { label: 'April',     month: 3, year: 2026 },
  { label: 'May',       month: 4, year: 2026 },
  { label: 'June',      month: 5, year: 2026 },
  { label: 'July',      month: 6, year: 2026 },
  { label: 'August',    month: 7, year: 2026 },
  { label: 'September', month: 8, year: 2026 },
];

const STORAGE_KEY_MB = 'campaign_monthly_budget_v1';

// Default monthly budget allocation — evenly spread as starting point
function defaultMonthlyBudget(budget, cats) {
  const result = {};
  cats.forEach(cat => {
    const total = budget[cat] || 0;
    result[cat] = {};
    // Smart default: ramp up April→August, drop in September
    const weights = [0.08, 0.14, 0.18, 0.22, 0.26, 0.12];
    CAMPAIGN_MONTHS.forEach((m, i) => {
      result[cat][m.label] = Math.round(total * weights[i]);
    });
  });
  return result;
}

function loadMonthlyBudget() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_MB);
    if (raw) return JSON.parse(raw);
  } catch {}
  return null;
}
function saveMonthlyBudget(d) {
  try { localStorage.setItem(STORAGE_KEY_MB, JSON.stringify(d)); } catch {}
}

export default function BudgetByMonth({ state }) {
  const cats = getCats(state.categories);
  const catColor = getCatColor(state.categories);

  const [monthlyBudget, setMonthlyBudget] = useState(() => {
    const saved = loadMonthlyBudget();
    if (saved) return saved;
    return defaultMonthlyBudget(state.budget, cats);
  });

  const [view, setView] = useState('table'); // 'table' | 'chart' | 'cashflow'
  const [editCell, setEditCell] = useState(null); // {cat, month}
  const [editVal, setEditVal] = useState('');

  const update = (next) => { setMonthlyBudget(next); saveMonthlyBudget(next); };

  // Ensure all cats have entries (in case new cats were added)
  const ensuredBudget = useMemo(() => {
    const b = { ...monthlyBudget };
    cats.forEach(cat => {
      if (!b[cat]) {
        b[cat] = {};
        CAMPAIGN_MONTHS.forEach(m => { b[cat][m.label] = 0; });
      }
    });
    return b;
  }, [monthlyBudget, cats]);

  const startEdit = (cat, month) => {
    setEditCell({ cat, month });
    setEditVal(String(ensuredBudget[cat]?.[month] || 0));
  };

  const commitEdit = () => {
    if (!editCell) return;
    const { cat, month } = editCell;
    const val = parseFloat(editVal) || 0;
    const next = {
      ...ensuredBudget,
      [cat]: { ...ensuredBudget[cat], [month]: val }
    };
    update(next);
    setEditCell(null);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') commitEdit();
    if (e.key === 'Escape') setEditCell(null);
  };

  // Monthly totals
  const monthTotals = CAMPAIGN_MONTHS.map(m => ({
    ...m,
    budgeted: cats.reduce((s, cat) => s + (ensuredBudget[cat]?.[m.label] || 0), 0),
    spent: state.expenses.filter(e => {
      const d = new Date(e.date);
      return d.getMonth() === m.month && d.getFullYear() === m.year && e.status === 'Paid';
    }).reduce((s, e) => s + e.amount, 0),
    committed: state.expenses.filter(e => {
      const d = new Date(e.date);
      return d.getMonth() === m.month && d.getFullYear() === m.year;
    }).reduce((s, e) => s + e.amount, 0),
  }));

  // Cat totals by month for chart
  const catMonthlyTotals = cats.map(cat => ({
    cat,
    color: catColor[cat] || '#888',
    total: CAMPAIGN_MONTHS.reduce((s, m) => s + (ensuredBudget[cat]?.[m.label] || 0), 0),
    allocated: state.budget[cat] || 0,
    months: CAMPAIGN_MONTHS.map(m => ensuredBudget[cat]?.[m.label] || 0),
  }));

  // Check for over/under allocation per category
  const allocationStatus = cats.map(cat => {
    const allocated = CAMPAIGN_MONTHS.reduce((s, m) => s + (ensuredBudget[cat]?.[m.label] || 0), 0);
    const total = state.budget[cat] || 0;
    return { cat, allocated, total, diff: allocated - total };
  });

  const overAllocated = allocationStatus.filter(a => a.diff > 1);
  const underAllocated = allocationStatus.filter(a => a.diff < -1);

  // Reset to defaults
  const resetToDefault = () => {
    if (!window.confirm('Reset monthly allocations to smart defaults? This will redistribute based on campaign phase weights.')) return;
    update(defaultMonthlyBudget(state.budget, cats));
  };

  // Distribute remaining evenly
  const autoDistribute = (cat) => {
    const total = state.budget[cat] || 0;
    const weights = [0.08, 0.14, 0.18, 0.22, 0.26, 0.12];
    const next = { ...ensuredBudget, [cat]: {} };
    CAMPAIGN_MONTHS.forEach((m, i) => { next[cat][m.label] = Math.round(total * weights[i]); });
    update(next);
  };

  const chartData = CAMPAIGN_MONTHS.map((m, mi) => {
    const obj = { name: m.label.slice(0,3) };
    cats.forEach(cat => { obj[cat] = ensuredBudget[cat]?.[m.label] || 0; });
    obj._spent = monthTotals[mi].spent;
    obj._committed = monthTotals[mi].committed;
    return obj;
  });

  return (
    <div>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:16 }}>
        <div style={{ display:'flex', gap:6 }}>
          {['table','chart','cashflow'].map(v => (
            <button key={v} className={`wn-tab ${view===v?'active':''}`} onClick={() => setView(v)}>
              {v==='table'?'Monthly Allocation':v==='chart'?'Chart View':'vs. Actual'}
            </button>
          ))}
        </div>
        <div style={{ display:'flex', gap:8 }}>
          <Btn variant="secondary" size="sm" onClick={resetToDefault}>Reset to defaults</Btn>
        </div>
      </div>

      {/* Allocation warnings */}
      {overAllocated.length > 0 && (
        <Alert type="warn">
          Over-allocated: {overAllocated.map(a => `${a.cat} (+${fmt(a.diff)})`).join(', ')} — monthly totals exceed budget line. Adjust or increase budget allocation.
        </Alert>
      )}

      {/* ── TABLE VIEW ── */}
      {view === 'table' && (
        <Card style={{ overflow:'hidden' }}>
          <div style={{ overflowX:'auto' }}>
            <table className="mbm-table">
              <thead>
                <tr>
                  <th className="mbm-th-cat">Category</th>
                  {CAMPAIGN_MONTHS.map(m => <th key={m.label} className="mbm-th-month">{m.label}</th>)}
                  <th className="mbm-th-total">Monthly Total</th>
                  <th className="mbm-th-total">Budget Line</th>
                  <th className="mbm-th-total">Diff</th>
                </tr>
              </thead>
              <tbody>
                {cats.map((cat, ci) => {
                  const catTotal = CAMPAIGN_MONTHS.reduce((s, m) => s + (ensuredBudget[cat]?.[m.label] || 0), 0);
                  const budgetLine = state.budget[cat] || 0;
                  const diff = catTotal - budgetLine;
                  return (
                    <tr key={cat} className={ci%2===0?'mbm-row-even':''}>
                      <td className="mbm-td-cat">
                        <div style={{ display:'flex', alignItems:'center', gap:8, justifyContent:'space-between' }}>
                          <span style={{ display:'flex', alignItems:'center', gap:6 }}>
                            <span className="cat-dot" style={{ background: catColor[cat]||'#888' }} />
                            {cat}
                          </span>
                          <button className="btn btn-ghost btn-xs" title="Auto-distribute by phase weights"
                            onClick={() => autoDistribute(cat)} style={{ fontSize:10, opacity:.6 }}>↺</button>
                        </div>
                      </td>
                      {CAMPAIGN_MONTHS.map(m => {
                        const val = ensuredBudget[cat]?.[m.label] || 0;
                        const isEditing = editCell?.cat===cat && editCell?.month===m.label;
                        return (
                          <td key={m.label} className="mbm-td-val">
                            {isEditing ? (
                              <input
                                className="mbm-cell-input"
                                type="number" min="0" value={editVal}
                                onChange={e => setEditVal(e.target.value)}
                                onBlur={commitEdit}
                                onKeyDown={handleKeyDown}
                                autoFocus
                              />
                            ) : (
                              <span
                                className={`mbm-cell-val ${val > 0 ? 'has-val' : 'zero-val'}`}
                                onClick={() => startEdit(cat, m.label)}
                                title="Click to edit"
                                style={{ borderBottomColor: catColor[cat]+'44' }}
                              >
                                {val > 0 ? fmtK(val) : '—'}
                              </span>
                            )}
                          </td>
                        );
                      })}
                      <td className="mbm-td-total mono">{catTotal > 0 ? fmt(catTotal) : '—'}</td>
                      <td className="mbm-td-total mono" style={{ color:'var(--text3)' }}>{fmt(budgetLine)}</td>
                      <td className="mbm-td-total mono" style={{ color: Math.abs(diff)<2?'var(--green2)':diff>0?'var(--red)':'var(--text3)', fontWeight: Math.abs(diff)>1?500:400 }}>
                        {Math.abs(diff) < 2 ? '✓' : (diff>0?'+':'')+fmtK(diff)}
                      </td>
                    </tr>
                  );
                })}
                {/* Monthly total row */}
                <tr className="mbm-totals-row">
                  <td className="mbm-td-cat" style={{ fontWeight:500 }}>Monthly total</td>
                  {monthTotals.map(m => (
                    <td key={m.label} className="mbm-td-total mono" style={{ fontWeight:500 }}>{fmtK(m.budgeted)}</td>
                  ))}
                  <td className="mbm-td-total mono" style={{ fontWeight:500 }}>
                    {fmt(monthTotals.reduce((s,m)=>s+m.budgeted,0))}
                  </td>
                  <td className="mbm-td-total mono" style={{ color:'var(--text3)' }}>
                    {fmt(cats.reduce((s,c)=>s+(state.budget[c]||0),0))}
                  </td>
                  <td></td>
                </tr>
              </tbody>
            </table>
          </div>
          <div style={{ padding:'8px 16px', fontSize:11, color:'var(--text3)', fontFamily:'var(--mono)', borderTop:'1px solid var(--border)' }}>
            Click any cell to edit · ↺ auto-distributes that category by phase weights (8% Apr / 14% May / 18% Jun / 22% Jul / 26% Aug / 12% Sep)
          </div>
        </Card>
      )}

      {/* ── CHART VIEW ── */}
      {view === 'chart' && (
        <>
          <Card style={{ marginBottom:16 }}>
            <div style={{ padding:'16px 20px' }}>
              <div className="chart-title" style={{ fontFamily:'var(--mono)', fontSize:11, letterSpacing:'.06em', textTransform:'uppercase', color:'var(--text3)', marginBottom:12 }}>
                Budgeted spending by month and category
              </div>
              <div style={{ display:'flex', flexWrap:'wrap', gap:10, marginBottom:12 }}>
                {cats.map(cat => (
                  <span key={cat} style={{ display:'flex', alignItems:'center', gap:5, fontSize:11, color:'var(--text2)' }}>
                    <span style={{ width:9, height:9, borderRadius:2, background:catColor[cat]||'#888', display:'inline-block' }} />
                    {cat}
                  </span>
                ))}
              </div>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={chartData} margin={{ top:10, right:10, bottom:0, left:-10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0ede8" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize:11, fill:'var(--text3)' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize:10, fill:'var(--text3)' }} axisLine={false} tickLine={false} tickFormatter={v=>'$'+Math.round(v/1000)+'k'} />
                  <Tooltip formatter={(v,n) => [fmt(v), n]} />
                  {cats.map(cat => (
                    <Bar key={cat} dataKey={cat} stackId="budget" fill={catColor[cat]||'#888'} name={cat} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Category monthly breakdown */}
          <Card>
            <CardHeader title="Category breakdown by month" />
            <div style={{ overflowX:'auto' }}>
              <table className="mbm-table">
                <thead>
                  <tr>
                    <th className="mbm-th-cat">Category</th>
                    {CAMPAIGN_MONTHS.map(m => <th key={m.label} className="mbm-th-month">{m.label}</th>)}
                    <th className="mbm-th-total">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {catMonthlyTotals.map((row, i) => (
                    <tr key={row.cat} className={i%2===0?'mbm-row-even':''}>
                      <td className="mbm-td-cat">
                        <span style={{ display:'flex', alignItems:'center', gap:6 }}>
                          <span className="cat-dot" style={{ background: row.color }} />
                          {row.cat}
                        </span>
                      </td>
                      {row.months.map((v, mi) => (
                        <td key={mi} className="mbm-td-val mono" style={{ textAlign:'right', color: v>0?'var(--text)':'var(--text3)', fontSize:12 }}>
                          {v > 0 ? fmtK(v) : '—'}
                        </td>
                      ))}
                      <td className="mbm-td-total mono" style={{ fontWeight:500 }}>{fmtK(row.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {/* ── VS ACTUAL VIEW ── */}
      {view === 'cashflow' && (
        <>
          <Card style={{ overflow:'hidden', marginBottom:16 }}>
            <div style={{ overflowX:'auto' }}>
              <table className="mbm-table">
                <thead>
                  <tr>
                    <th className="mbm-th-cat">Month</th>
                    <th className="mbm-th-total" style={{ textAlign:'right' }}>Budgeted</th>
                    <th className="mbm-th-total" style={{ textAlign:'right' }}>Committed</th>
                    <th className="mbm-th-total" style={{ textAlign:'right' }}>Paid</th>
                    <th className="mbm-th-total" style={{ textAlign:'right' }}>vs. Budget</th>
                    <th className="mbm-th-total" style={{ textAlign:'right' }}>% Used</th>
                  </tr>
                </thead>
                <tbody>
                  {monthTotals.map((m, i) => {
                    const diff = m.committed - m.budgeted;
                    const p = m.budgeted ? Math.round(m.committed/m.budgeted*100) : 0;
                    return (
                      <tr key={m.label} className={i%2===0?'mbm-row-even':''}>
                        <td className="mbm-td-cat" style={{ fontWeight:500 }}>{m.label}</td>
                        <td className="mbm-td-total mono" style={{ textAlign:'right' }}>{fmtK(m.budgeted)}</td>
                        <td className="mbm-td-total mono" style={{ textAlign:'right', color:'var(--text2)' }}>{m.committed>0?fmtK(m.committed):'—'}</td>
                        <td className="mbm-td-total mono" style={{ textAlign:'right', color:'var(--green2)' }}>{m.spent>0?fmtK(m.spent):'—'}</td>
                        <td className="mbm-td-total mono" style={{ textAlign:'right', fontWeight:500, color:diff>0?'var(--red)':diff<0?'var(--green2)':'var(--text3)' }}>
                          {Math.abs(diff)<1?'—':(diff>0?'+':'')+fmtK(diff)}
                        </td>
                        <td className="mbm-td-total" style={{ textAlign:'right' }}>
                          {m.budgeted > 0 ? (
                            <span style={{ fontFamily:'var(--mono)', fontSize:12, padding:'2px 6px', borderRadius:2,
                              background: p>100?'#fde8e8':p>80?'#fef9ec':'#e8f5ee',
                              color: p>100?'var(--red)':p>80?'#7d5a00':'var(--green)' }}>
                              {p}%
                            </span>
                          ) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="mbm-totals-row">
                    <td className="mbm-td-cat" style={{ fontWeight:500 }}>Campaign total</td>
                    <td className="mbm-td-total mono" style={{ textAlign:'right', fontWeight:500 }}>{fmt(monthTotals.reduce((s,m)=>s+m.budgeted,0))}</td>
                    <td className="mbm-td-total mono" style={{ textAlign:'right', fontWeight:500 }}>{fmt(monthTotals.reduce((s,m)=>s+m.committed,0))}</td>
                    <td className="mbm-td-total mono" style={{ textAlign:'right', fontWeight:500, color:'var(--green2)' }}>{fmt(monthTotals.reduce((s,m)=>s+m.spent,0))}</td>
                    <td></td><td></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>

          <Card>
            <div style={{ padding:'16px 20px' }}>
              <div className="chart-title" style={{ fontFamily:'var(--mono)', fontSize:11, letterSpacing:'.06em', textTransform:'uppercase', color:'var(--text3)', marginBottom:12 }}>
                Budgeted vs. committed by month
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={monthTotals.map(m=>({name:m.label.slice(0,3),budgeted:m.budgeted,committed:m.committed,paid:m.spent}))} margin={{top:10,right:10,bottom:0,left:-10}}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0ede8" vertical={false}/>
                  <XAxis dataKey="name" tick={{fontSize:11,fill:'var(--text3)'}} axisLine={false} tickLine={false}/>
                  <YAxis tick={{fontSize:10,fill:'var(--text3)'}} axisLine={false} tickLine={false} tickFormatter={v=>'$'+Math.round(v/1000)+'k'}/>
                  <Tooltip formatter={(v,n)=>[fmt(v),n==='budgeted'?'Budgeted':n==='committed'?'Committed (all statuses)':'Paid']}/>
                  <Bar dataKey="budgeted" fill="#cdd8e8" radius={[2,2,0,0]} name="budgeted"/>
                  <Bar dataKey="committed" fill="#0d1b2a" radius={[2,2,0,0]} name="committed"/>
                  <Bar dataKey="paid" fill="#27ae60" radius={[2,2,0,0]} name="paid"/>
                </BarChart>
              </ResponsiveContainer>
              <div style={{display:'flex',gap:16,marginTop:8,justifyContent:'center'}}>
                {[['#cdd8e8','Budgeted'],['#0d1b2a','Committed'],['#27ae60','Paid']].map(([c,l])=>(
                  <span key={l} style={{display:'flex',alignItems:'center',gap:5,fontSize:11,color:'var(--text3)'}}>
                    <span style={{width:12,height:12,borderRadius:2,background:c,display:'inline-block'}}/>
                    {l}
                  </span>
                ))}
              </div>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
