import { useState } from 'react';
import { fmt, fmtK, pct, sumExp, sumInc, cashOnHand, MONTHS_FULL, getCats, getCatColor, PRESET_COLORS } from './store';
import { Card, CardHeader, CatDot, Pill, Alert, EmptyState, Btn, ProgressBar, FieldLabel, Tag } from './components';
import BudgetByMonth from './BudgetByMonth';
import './pages.css';

// ── BUDGET LINES ─────────────────────────────────────────────
export function BudgetLines({ state, onEdit }) {
  const cats = getCats(state.categories);
  const catColor = getCatColor(state.categories);
  const [budgetTab, setBudgetTab] = useState('lines');
  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Budget <em>Lines</em></h1>
          <div className="page-sub">Allocated vs. spent per category</div>
        </div>
        <div style={{display:'flex',gap:8,alignItems:'center'}}>
          <div className="wn-tabs">
            {[['lines','By Category'],['monthly','By Month']].map(([id,label])=>(
              <button key={id} className={`wn-tab ${budgetTab===id?'active':''}`} onClick={()=>setBudgetTab(id)}>{label}</button>
            ))}
          </div>
          {budgetTab==='lines' && <Btn variant="secondary" onClick={onEdit}>Edit Allocations</Btn>}
        </div>
      </div>
      {budgetTab==='monthly' && <BudgetByMonth state={state} />}
      {budgetTab==='lines' && <>
      {cats.map(cat => {
        const budg = state.budget[cat] || 0;
        const paid = sumExp(state.expenses, cat, 'Paid');
        const total = sumExp(state.expenses, cat);
        const p = pct(paid, budg);
        const over = paid > budg;
        const catExps = state.expenses.filter(e => e.cat === cat).sort((a,b) => b.date.localeCompare(a.date));
        return (
          <Card key={cat} style={{ marginBottom: 14 }}>
            <div className="bl-header">
              <div className="bl-name">
                <span className="cat-dot" style={{ background: catColor[cat] || '#888' }} /> {cat}
              </div>
              <div className="bl-stats">
                <div className="bl-nums">
                  <span className="bl-paid">{fmt(paid)}</span>
                  <span className="bl-of"> paid · {fmt(total)} committed of {fmt(budg)} budgeted</span>
                </div>
                <div style={{ width: 110 }}>
                  <ProgressBar value={paid} max={budg} color={catColor[cat]} warn />
                  <div className={`bl-pct ${over ? 'over' : ''}`}>{p}% {over ? '⚠ OVER' : ''}</div>
                </div>
              </div>
            </div>
            <table className="data-table">
              <thead><tr>
                <th>Date</th><th>Vendor</th><th>Description</th>
                <th style={{textAlign:'right'}}>Amount</th><th>Status</th><th>Method</th>
              </tr></thead>
              <tbody>
                {catExps.length ? catExps.map(e => (
                  <tr key={e.id}>
                    <td className="mono">{e.date}</td>
                    <td style={{fontWeight:500}}>{e.vendor}</td>
                    <td style={{color:'var(--text2)',fontSize:12}}>{e.desc||'—'}</td>
                    <td className="mono" style={{textAlign:'right',fontWeight:500}}>{fmt(e.amount)}</td>
                    <td><Pill status={e.status} /></td>
                    <td className="mono" style={{color:'var(--text3)',fontSize:11}}>{e.payment}{e.ref?' #'+e.ref:''}</td>
                  </tr>
                )) : <tr><td colSpan={6}><EmptyState text="No expenses in this category" /></td></tr>}
              </tbody>
            </table>
          </Card>
        );
      })}
    </>}
    </div>
  );
}

// ── EXPENSE LOG ──────────────────────────────────────────────
export function ExpenseLog({ state, onAdd, onEdit, onDelete }) {
  const [catF, setCatF] = useState('');
  const [statusF, setStatusF] = useState('');
  const cats = getCats(state.categories);
  const catColor = getCatColor(state.categories);

  const filtered = state.expenses
    .filter(e => (!catF || e.cat === catF) && (!statusF || e.status === statusF))
    .sort((a,b) => b.date.localeCompare(a.date));
  const total = filtered.reduce((s,e) => s+e.amount, 0);

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Expense <em>Log</em></h1>
          <div className="page-sub">{filtered.length} expense(s) · {fmt(total)} total</div>
        </div>
        <div className="header-actions">
          <select className="filter-select" value={catF} onChange={e=>setCatF(e.target.value)}>
            <option value="">All categories</option>
            {cats.map(c => <option key={c}>{c}</option>)}
          </select>
          <select className="filter-select" value={statusF} onChange={e=>setStatusF(e.target.value)}>
            <option value="">All statuses</option>
            {['Planned','Due','Paid','Overdue'].map(s => <option key={s}>{s}</option>)}
          </select>
          <Btn variant="primary" onClick={onAdd}>+ Expense</Btn>
        </div>
      </div>
      <Card>
        <table className="data-table">
          <thead><tr>
            <th>Date</th><th>Vendor / Description</th><th>Category</th>
            <th style={{textAlign:'right'}}>Amount</th><th>Status</th><th>Method</th><th></th>
          </tr></thead>
          <tbody>
            {filtered.length ? filtered.map(e => (
              <tr key={e.id}>
                <td className="mono">{e.date}</td>
                <td>
                  <div style={{fontWeight:500}}>{e.vendor}</div>
                  <div style={{fontSize:11,color:'var(--text3)'}}>{e.desc||''}</div>
                </td>
                <td>
                  <span style={{display:'flex',alignItems:'center',gap:5}}>
                    <span className="cat-dot" style={{background: catColor[e.cat]||'#888'}}/>
                    {e.cat}
                  </span>
                </td>
                <td className="mono" style={{textAlign:'right',fontWeight:500}}>{fmt(e.amount)}</td>
                <td><Pill status={e.status} /></td>
                <td className="mono" style={{fontSize:11,color:'var(--text3)'}}>{e.payment}{e.ref?' #'+e.ref:''}</td>
                <td style={{textAlign:'right',whiteSpace:'nowrap'}}>
                  <button className="btn btn-ghost" onClick={()=>onEdit(e)}>Edit</button>
                  <button className="btn btn-ghost btn-ghost-danger" onClick={()=>onDelete(e.id)}>×</button>
                </td>
              </tr>
            )) : <tr><td colSpan={7}><EmptyState text="No expenses match the current filter" /></td></tr>}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

// ── INCOME / RECEIPTS ────────────────────────────────────────
export function IncomePage({ state, onAdd, onDelete }) {
  const sorted = [...state.income].sort((a,b) => b.date.localeCompare(a.date));
  const total = sumInc(state.income);
  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Income & <em>Receipts</em></h1>
          <div className="page-sub">{state.income.length} receipt(s) · {fmt(total)} total raised</div>
        </div>
        <Btn variant="primary" onClick={onAdd}>+ Income</Btn>
      </div>
      <Card>
        <table className="data-table">
          <thead><tr>
            <th>Date</th><th>Source / Donor</th><th>Type</th>
            <th style={{textAlign:'right'}}>Amount</th><th>Method</th><th>Notes</th><th></th>
          </tr></thead>
          <tbody>
            {sorted.length ? sorted.map(r => (
              <tr key={r.id}>
                <td className="mono">{r.date}</td>
                <td style={{fontWeight:500}}>{r.source}</td>
                <td><Tag>{r.type}</Tag></td>
                <td className="mono" style={{textAlign:'right',fontWeight:500,color:'var(--green2)'}}>{fmt(r.amount)}</td>
                <td className="mono" style={{fontSize:11,color:'var(--text3)'}}>{r.method}</td>
                <td style={{fontSize:12,color:'var(--text3)'}}>{r.notes||'—'}</td>
                <td style={{textAlign:'right'}}>
                  <button className="btn btn-ghost btn-ghost-danger" onClick={()=>onDelete(r.id)}>×</button>
                </td>
              </tr>
            )) : <tr><td colSpan={7}><EmptyState text="No income logged yet" /></td></tr>}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

// ── CASH FLOW ────────────────────────────────────────────────
export function CashFlow({ state }) {
  const year = 2026;
  let runBal = state.settings.openingBalance || 0;
  let totInc = 0, totExp = 0;

  const rows = [3,4,5,6,7,8].map(m => {
    const openBal = runBal;
    const inc = state.income.filter(r => { const d = new Date(r.date); return d.getMonth()===m && d.getFullYear()===year; }).reduce((s,r)=>s+r.amount,0);
    const exp = state.expenses.filter(e => { const d = new Date(e.date); return d.getMonth()===m && d.getFullYear()===year && e.status==='Paid'; }).reduce((s,e)=>s+e.amount,0);
    const net = inc - exp;
    runBal += net;
    totInc += inc; totExp += exp;
    return { month: MONTHS_FULL[m], inc, exp, net, openBal, closeBal: runBal };
  });

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Monthly <em>Cash Flow</em></h1>
          <div className="page-sub">Income vs. paid expenses · rolling balance</div>
        </div>
      </div>
      <Card style={{overflow:'hidden'}}>
        <div className="cf-table">
          <div className="cf-header">
            <div className="cf-cell label">Month</div>
            <div className="cf-cell">Income</div>
            <div className="cf-cell">Expenses</div>
            <div className="cf-cell">Net</div>
            <div className="cf-cell">Opening Bal</div>
            <div className="cf-cell">Closing Bal</div>
          </div>
          {rows.map(r => (
            <div key={r.month} className="cf-row">
              <div className="cf-cell label" style={{fontWeight:500,color:'var(--text)'}}>{r.month}</div>
              <div className={`cf-cell ${r.inc>0?'income':''}`}>{r.inc>0?fmt(r.inc):'—'}</div>
              <div className={`cf-cell ${r.exp>0?'expense':''}`}>{r.exp>0?fmt(r.exp):'—'}</div>
              <div className={`cf-cell ${r.net>0?'net-pos':r.net<0?'net-neg':''}`}>{r.net!==0?(r.net>0?'+':'')+fmt(r.net):'—'}</div>
              <div className="cf-cell" style={{color:'var(--text3)'}}>{fmt(r.openBal)}</div>
              <div className={`cf-cell ${r.closeBal>=0?'bal-pos':'bal-neg'}`}>{fmt(r.closeBal)}</div>
            </div>
          ))}
          <div className="cf-total">
            <div className="cf-cell label">TOTAL</div>
            <div className="cf-cell income">{fmt(totInc)}</div>
            <div className="cf-cell expense">{fmt(totExp)}</div>
            <div className={`cf-cell ${totInc-totExp>=0?'net-pos':'net-neg'}`}>{(totInc-totExp>=0?'+':'')+fmt(totInc-totExp)}</div>
            <div className="cf-cell" style={{color:'var(--slate2)'}}>{fmt(state.settings.openingBalance||0)}</div>
            <div className={`cf-cell ${cashOnHand(state)>=0?'bal-pos':'bal-neg'}`}>{fmt(cashOnHand(state))}</div>
          </div>
        </div>
      </Card>
    </div>
  );
}

// ── OCPF RECONCILE ───────────────────────────────────────────
export function OCPFPage({ state, onImport }) {
  const [raw, setRaw] = useState('');
  const [results, setResults] = useState(null);

  const loadSample = () => {
    setRaw(`Date\tPayee\tPurpose\tAmount
2026-04-08\tVAN VoteBuilder\tAnnual access fee\t600.00
2026-04-10\tMaria Santos\tCampaign manager salary April\t2500.00
2026-04-15\tUSPS\tPostage deposit\t1200.00
2026-04-22\tLawrence Print Co.\tWalk literature printing\t1100.00
2026-05-01\tMaria Santos\tCampaign manager salary May\t2500.00
2026-05-08\tMeta Platforms\tFacebook advertising\t800.00
2026-05-12\tErikson Communication Group\tData consulting\t2750.00
2026-06-18\tWebScape LLC\tWebsite hosting\t299.00`);
  };

  const parse = () => {
    const lines = raw.trim().split('\n').filter(Boolean);
    const sep = lines[0].includes('\t') ? '\t' : ',';
    const rows = lines.slice(1).map(l => {
      const p = l.split(sep);
      return { date:(p[0]||'').trim(), payee:(p[1]||'').trim(), purpose:(p[2]||'').trim(), amount: parseFloat((p[3]||'').replace(/[$,\s]/g,''))||0 };
    }).filter(r => r.payee && r.amount > 0);

    const matched=[], unmatched=[];
    rows.forEach(r => {
      const hit = state.expenses.find(e => {
        const nameMatch = e.vendor.toLowerCase().replace(/[^a-z]/g,'').includes(r.payee.toLowerCase().replace(/[^a-z]/g,'').slice(0,6));
        return nameMatch && Math.abs(e.amount - r.amount) < 0.02;
      });
      if (hit) matched.push({ ocpf: r, local: hit });
      else unmatched.push(r);
    });
    setResults({ matched, unmatched });
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">OCPF <em>Reconciliation</em></h1>
          <div className="page-sub">Match your OCPF filing export against logged expenses</div>
        </div>
      </div>
      <Alert type="info">
        OCPF does not offer a public API. Log in to your OCPF filer portal, export a report as CSV or tab-delimited text, and paste it below.
      </Alert>
      <Card style={{marginBottom:16}}>
        <CardHeader title="Paste OCPF export" />
        <div style={{padding:16}}>
          <div style={{fontSize:12,color:'var(--text3)',marginBottom:8,fontFamily:'var(--mono)'}}>
            Expected columns: Date · Payee · Purpose · Amount (tab or comma separated)
          </div>
          <textarea className="ocpf-textarea" value={raw} onChange={e => setRaw(e.target.value)}
            placeholder={"Date\tPayee\tPurpose\tAmount\n2026-04-15\tUSPS\tPostage\t247.50"} />
          <div style={{display:'flex',gap:8,marginTop:10}}>
            <Btn variant="navy" onClick={parse}>Parse & Match</Btn>
            <Btn variant="secondary" onClick={loadSample}>Load sample data</Btn>
          </div>
        </div>
      </Card>
      {results && (
        <>
          <div className={`alert alert-${results.unmatched.length===0?'success':'warn'}`} style={{display:'flex',gap:10}}>
            <span>{results.unmatched.length===0?'✓':'⚑'}</span>
            <span>Parsed <strong>{results.matched.length+results.unmatched.length}</strong> transactions: <strong>{results.matched.length} matched</strong>, <strong>{results.unmatched.length} unmatched</strong></span>
          </div>
          {results.unmatched.length > 0 && (
            <Card style={{marginBottom:12}}>
              <CardHeader title={<span style={{color:'var(--red)'}}>⚠ Unmatched — action required</span>} />
              <table className="data-table">
                <thead><tr><th>Date</th><th>OCPF Payee</th><th>Purpose</th><th style={{textAlign:'right'}}>Amount</th><th></th></tr></thead>
                <tbody>
                  {results.unmatched.map((r,i) => (
                    <tr key={i}>
                      <td className="mono">{r.date}</td>
                      <td style={{fontWeight:500}}>{r.payee}</td>
                      <td style={{color:'var(--text2)',fontSize:12}}>{r.purpose}</td>
                      <td className="mono" style={{textAlign:'right',fontWeight:500}}>{fmt(r.amount)}</td>
                      <td><Btn variant="secondary" size="xs" onClick={()=>onImport(r)}>Import</Btn></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
          {results.matched.length > 0 && (
            <Card>
              <CardHeader title={<span style={{color:'var(--green2)'}}>✓ Matched</span>} />
              <table className="data-table">
                <thead><tr><th>Date</th><th>OCPF Payee</th><th>Matched to</th><th style={{textAlign:'right'}}>Amount</th><th>Status</th></tr></thead>
                <tbody>
                  {results.matched.map((m,i) => (
                    <tr key={i}>
                      <td className="mono">{m.ocpf.date}</td>
                      <td>{m.ocpf.payee}</td>
                      <td style={{color:'var(--green)'}}> → {m.local.vendor}</td>
                      <td className="mono" style={{textAlign:'right'}}>{fmt(m.ocpf.amount)}</td>
                      <td><Pill status={m.local.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

// ── SETTINGS ─────────────────────────────────────────────────
export function Settings({ state, onSave, onSaveCategories }) {
  const [form, setForm] = useState({ ...state.settings });
  const [cats, setCats] = useState(state.categories.map(c => ({ ...c })));
  const [saved, setSaved] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState('#2980b9');
  const [editingIdx, setEditingIdx] = useState(null);
  const set = (k,v) => setForm(f => ({...f,[k]:v}));

  const handleSave = () => {
    onSave(form);
    onSaveCategories(cats);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const addCat = () => {
    const name = newCatName.trim();
    if (!name) return;
    if (cats.find(c => c.name.toLowerCase() === name.toLowerCase())) {
      alert('A category with that name already exists.'); return;
    }
    setCats(prev => [...prev, { name, color: newCatColor }]);
    setNewCatName('');
    setNewCatColor('#2980b9');
  };

  const removeCat = (idx) => {
    const cat = cats[idx];
    const inUse = state.expenses.some(e => e.cat === cat.name);
    if (inUse && !window.confirm(`"${cat.name}" has expenses assigned to it. Remove anyway? Those expenses will keep the category name but it won't appear in the budget.`)) return;
    setCats(prev => prev.filter((_,i) => i !== idx));
  };

  const updateCat = (idx, field, val) => {
    setCats(prev => prev.map((c,i) => i === idx ? { ...c, [field]: val } : c));
  };

  const moveCat = (idx, dir) => {
    const next = [...cats];
    const swap = idx + dir;
    if (swap < 0 || swap >= next.length) return;
    [next[idx], next[swap]] = [next[swap], next[idx]];
    setCats(next);
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <div><h1 className="page-title">Campaign <em>Settings</em></h1></div>
        {saved && <span style={{fontFamily:'var(--mono)',fontSize:12,color:'var(--green2)'}}>Saved ✓</span>}
      </div>

      {/* Campaign Info */}
      <div className="settings-section">
        <div className="settings-section-title">Campaign Information</div>
        <div className="settings-body">
          <div className="form-row fr-2">
            <div><FieldLabel>Campaign / Committee Name</FieldLabel><input className="form-input" value={form.name} onChange={e=>set('name',e.target.value)} /></div>
            <div><FieldLabel>OCPF CPF ID</FieldLabel><input className="form-input" value={form.cpfid} onChange={e=>set('cpfid',e.target.value)} placeholder="e.g. 17042" /></div>
          </div>
          <div className="form-row fr-2">
            <div><FieldLabel>Primary Election Date</FieldLabel><input className="form-input" type="date" value={form.primaryDate} onChange={e=>set('primaryDate',e.target.value)} /></div>
            <div><FieldLabel>Treasurer Name</FieldLabel><input className="form-input" value={form.treasurer} onChange={e=>set('treasurer',e.target.value)} placeholder="Full legal name" /></div>
          </div>
        </div>
      </div>

      {/* Finance */}
      <div className="settings-section">
        <div className="settings-section-title">Budget & Finance</div>
        <div className="settings-body">
          <div className="form-row fr-2">
            <div><FieldLabel>Total Campaign Budget ($)</FieldLabel><input className="form-input" type="number" value={form.totalBudget} onChange={e=>set('totalBudget',parseFloat(e.target.value)||0)} /></div>
            <div><FieldLabel>Opening Cash Balance ($)</FieldLabel><input className="form-input" type="number" value={form.openingBalance} onChange={e=>set('openingBalance',parseFloat(e.target.value)||0)} /></div>
          </div>
        </div>
      </div>

      {/* CATEGORIES */}
      <div className="settings-section">
        <div className="settings-section-title">Budget Categories</div>
        <div className="settings-body">
          <div style={{fontSize:12,color:'var(--text3)',marginBottom:14}}>
            Add, rename, reorder, or remove budget categories. Categories in use by existing expenses can be renamed but removing them will orphan those expenses.
          </div>

          {/* Existing cats */}
          <div className="cat-list">
            {cats.map((cat, idx) => (
              <div key={idx} className={`cat-row ${editingIdx === idx ? 'editing' : ''}`}>
                <div className="cat-row-left">
                  <div className="cat-reorder">
                    <button className="reorder-btn" onClick={() => moveCat(idx, -1)} disabled={idx===0}>▲</button>
                    <button className="reorder-btn" onClick={() => moveCat(idx, 1)} disabled={idx===cats.length-1}>▼</button>
                  </div>
                  <span className="cat-color-swatch" style={{background: cat.color}} onClick={() => setEditingIdx(editingIdx===idx?null:idx)} title="Click to change color" />
                  {editingIdx === idx ? (
                    <input
                      className="form-input cat-name-input"
                      value={cat.name}
                      onChange={e => updateCat(idx, 'name', e.target.value)}
                      onBlur={() => setEditingIdx(null)}
                      autoFocus
                    />
                  ) : (
                    <span className="cat-name" onClick={() => setEditingIdx(idx)}>{cat.name}</span>
                  )}
                </div>
                <div className="cat-row-right">
                  {editingIdx === idx && (
                    <div className="color-picker-row">
                      {PRESET_COLORS.map(c => (
                        <button key={c} className={`color-swatch ${cat.color===c?'selected':''}`}
                          style={{background:c}} onClick={() => updateCat(idx, 'color', c)} />
                      ))}
                      <input type="color" value={cat.color} onChange={e => updateCat(idx, 'color', e.target.value)}
                        title="Custom color" className="color-custom-input" />
                    </div>
                  )}
                  <span style={{fontSize:11,color:'var(--text3)',fontFamily:'var(--mono)'}}>
                    {state.expenses.filter(e=>e.cat===cat.name).length} expenses
                  </span>
                  <button className="btn btn-ghost btn-ghost-danger btn-sm" onClick={() => removeCat(idx)}>Remove</button>
                </div>
              </div>
            ))}
          </div>

          {/* Add new */}
          <div className="cat-add-row">
            <span className="cat-color-swatch" style={{background: newCatColor, cursor:'default'}} />
            <input
              className="form-input"
              style={{flex:1}}
              value={newCatName}
              onChange={e => setNewCatName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addCat()}
              placeholder="New category name..."
            />
            <div className="color-picker-mini">
              {PRESET_COLORS.slice(0,8).map(c => (
                <button key={c} className={`color-swatch ${newCatColor===c?'selected':''}`}
                  style={{background:c}} onClick={() => setNewCatColor(c)} />
              ))}
              <input type="color" value={newCatColor} onChange={e => setNewCatColor(e.target.value)}
                className="color-custom-input" title="Custom color" />
            </div>
            <Btn variant="navy" onClick={addCat}>Add</Btn>
          </div>
        </div>
      </div>

      <Btn variant="navy" onClick={handleSave}>Save All Settings</Btn>
    </div>
  );
}
