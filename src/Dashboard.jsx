import { useMemo } from 'react';
import { BarChart, Bar, PieChart, Pie, Cell, Tooltip, ResponsiveContainer, XAxis, YAxis, CartesianGrid } from 'recharts';
import { fmt, fmtK, pct, sumExp, sumInc, cashOnHand, CATS, CAT_COLOR, pillClass } from './store';
import { MetricCard, Card, CardHeader, CatDot, Pill, Alert, EmptyState, Btn } from './components';
import './dashboard.css';

export default function Dashboard({ state, onAddExpense, onAddIncome, onNavExpenses }) {
  const paid = sumExp(state.expenses, null, 'Paid');
  const inc = sumInc(state.income);
  const tb = state.settings.totalBudget || 1;
  const coh = cashOnHand(state);
  const pp = pct(paid, tb);

  const overdue = state.expenses.filter(e => e.status === 'Overdue');
  const due = state.expenses.filter(e => e.status === 'Due');

  const catPieData = useMemo(() =>
    CATS.map(c => ({ name: c, value: sumExp(state.expenses, c, 'Paid') })).filter(d => d.value > 0),
    [state.expenses]
  );

  const budgetBarData = useMemo(() =>
    CATS.map(c => ({
      name: c.slice(0,4),
      budgeted: state.budget[c] || 0,
      spent: sumExp(state.expenses, c),
    })),
    [state.expenses, state.budget]
  );

  const recent = useMemo(() =>
    [...state.expenses].sort((a,b) => b.date.localeCompare(a.date)).slice(0,7),
    [state.expenses]
  );

  const primary = new Date(state.settings.primaryDate + 'T00:00:00');
  const primaryLabel = primary.toLocaleDateString('en-US', { month:'long', day:'numeric', year:'numeric' });

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Campaign <em>Finance</em> Dashboard</h1>
          <div className="page-sub">{state.settings.name} · Primary: {primaryLabel}</div>
        </div>
        <div className="header-actions">
          <Btn variant="secondary" size="sm" onClick={onAddIncome}>+ Income</Btn>
          <Btn variant="primary" onClick={onAddExpense}>+ Expense</Btn>
        </div>
      </div>

      {/* Alerts */}
      {overdue.length > 0 && (
        <Alert type="danger">
          {overdue.length} overdue expense(s) — {fmt(overdue.reduce((s,e)=>s+e.amount,0))} total. Update status.
        </Alert>
      )}
      {due.length > 0 && (
        <Alert type="warn">
          {due.length} expense(s) due — {fmt(due.reduce((s,e)=>s+e.amount,0))} owed. Mark as paid when settled.
        </Alert>
      )}
      {pp > 80 && (
        <Alert type="danger">Budget alert: {pp}% of total budget has been spent.</Alert>
      )}

      {/* Metric cards */}
      <div className="metrics-grid">
        <MetricCard label="Total Budget" value={fmtK(tb)} sub={`${fmtK(tb-paid)} remaining`} color="navy" pct={pp} />
        <MetricCard label="Paid Expenses" value={fmtK(paid)} sub={`${pp}% of budget used`} color="red" pct={pp} />
        <MetricCard label="Cash on Hand" value={fmtK(coh)} sub={coh >= 0 ? 'Positive balance' : '⚠ Deficit'} subClass={coh>=0?'up':'down'} color="green" pct={Math.min(100,pct(coh,tb))} />
        <MetricCard label="Total Raised" value={fmtK(inc)} sub={`${state.income.length} receipts logged`} color="gold" pct={Math.min(100,pct(inc,tb))} />
      </div>

      {/* Charts */}
      <div className="chart-grid">
        <Card>
          <div className="chart-card-inner">
            <div className="chart-title">Spending by category</div>
            <div className="chart-legend">
              {catPieData.map(d => (
                <span key={d.name} className="legend-item">
                  <span className="legend-dot" style={{ background: CAT_COLOR[d.name] }} />
                  {d.name} {fmtK(d.value)}
                </span>
              ))}
            </div>
            {catPieData.length ? (
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={catPieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" paddingAngle={2}>
                    {catPieData.map((d,i) => <Cell key={i} fill={CAT_COLOR[d.name]} stroke="#fff" strokeWidth={2} />)}
                  </Pie>
                  <Tooltip formatter={(v) => fmt(v)} />
                </PieChart>
              </ResponsiveContainer>
            ) : <EmptyState text="No paid expenses yet" />}
          </div>
        </Card>

        <Card>
          <div className="chart-card-inner">
            <div className="chart-title">Budget vs. actual</div>
            <div className="chart-legend">
              <span className="legend-item"><span className="legend-dot" style={{background:'#cdd8e8'}} />Budgeted</span>
              <span className="legend-item"><span className="legend-dot" style={{background:'var(--navy)'}} />Spent</span>
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={budgetBarData} barGap={2} margin={{top:0,right:0,bottom:0,left:-20}}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0ede8" vertical={false} />
                <XAxis dataKey="name" tick={{fontSize:10, fill:'var(--text3)'}} axisLine={false} tickLine={false} />
                <YAxis tick={{fontSize:10, fill:'var(--text3)'}} axisLine={false} tickLine={false} tickFormatter={v=>'$'+Math.round(v/1000)+'k'} />
                <Tooltip formatter={(v,n) => [fmt(v), n==='budgeted'?'Budgeted':'Spent']} />
                <Bar dataKey="budgeted" fill="#cdd8e8" radius={[2,2,0,0]} />
                <Bar dataKey="spent" radius={[2,2,0,0]}>
                  {budgetBarData.map((d,i) => <Cell key={i} fill={CAT_COLOR[CATS[i]]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Recent transactions */}
      <Card>
        <CardHeader
          title="Recent transactions"
          action={<Btn variant="secondary" size="sm" onClick={onNavExpenses}>View all →</Btn>}
        />
        {recent.length ? recent.map(e => (
          <div key={e.id} className="recent-row">
            <div className="recent-icon" style={{ background: CAT_COLOR[e.cat]+'18', color: CAT_COLOR[e.cat] }}>
              {e.cat.slice(0,3).toUpperCase()}
            </div>
            <div className="recent-info">
              <div className="recent-vendor">{e.vendor}</div>
              <div className="recent-meta">{e.date} · {e.desc || '—'}</div>
            </div>
            <div className="recent-right">
              <Pill status={e.status} />
              <span className="recent-amount">{fmt(e.amount)}</span>
            </div>
          </div>
        )) : <EmptyState text="No expenses logged yet" />}
      </Card>
    </div>
  );
}
