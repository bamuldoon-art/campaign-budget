import { useState, useEffect } from 'react';
import { loadState, saveState, fmt, pct, sumExp, sumInc, cashOnHand } from './store';
import Dashboard from './Dashboard';
import { BudgetLines, ExpenseLog, IncomePage, CashFlow, OCPFPage, Settings } from './Pages';
import { ExpenseModal, IncomeModal, BudgetModal } from './Modals';
import PTG from './PTG';
import WinNumber from './WinNumber';
import PrecinctMap from './PrecinctMap';
import './App.css';

const NAV = [
  { section: 'Overview' },
  { id:'dashboard',   label:'Dashboard',          icon:'◈' },
  { id:'budget',      label:'Budget Lines',        icon:'▤' },
  { id:'cashflow',    label:'Cash Flow',           icon:'⇅' },
  { section: 'Field' },
  { id:'ptg',         label:'Progress to Goal',   icon:'◎' },
  { id:'winnumber',   label:'Win Number',          icon:'✦' },
  { id:'precincts',   label:'Precinct Data',       icon:'⊞' },
  { section: 'Transactions' },
  { id:'expenses',    label:'Expenses',            icon:'↑', badge:'expenses' },
  { id:'income',      label:'Income / Receipts',  icon:'↓', badge:'income' },
  { section: 'Compliance' },
  { id:'ocpf',        label:'OCPF Reconcile',      icon:'⊠' },
  { section: 'Admin' },
  { id:'settings',    label:'Settings',            icon:'◇' },
];

export default function App() {
  const [state, setState] = useState(loadState);
  const [page, setPage] = useState('dashboard');
  const [modal, setModal] = useState(null);
  const [editingExpense, setEditingExpense] = useState(null);

  useEffect(() => { saveState(state); }, [state]);

  const pd = new Date(state.settings.primaryDate + 'T00:00:00');
  const daysLeft = Math.ceil((pd - new Date()) / 86400000);
  const primaryLabel = pd.toLocaleDateString('en-US', { month:'short', day:'numeric', year:'numeric' });

  const coh = cashOnHand(state);
  const paid = sumExp(state.expenses, null, 'Paid');
  const inc = sumInc(state.income);
  const tb = state.settings.totalBudget || 1;

  const addExpense = (exp) => {
    if (editingExpense) {
      setState(s => ({ ...s, expenses: s.expenses.map(e => e.id === editingExpense.id ? { ...exp, id: editingExpense.id } : e) }));
    } else {
      setState(s => ({ ...s, expenses: [...s.expenses, { ...exp, id: s.nextEid }], nextEid: s.nextEid + 1 }));
    }
    setModal(null); setEditingExpense(null);
  };

  const deleteExpense = (id) => {
    if (!window.confirm('Delete this expense?')) return;
    setState(s => ({ ...s, expenses: s.expenses.filter(e => e.id !== id) }));
  };

  const openEditExpense = (exp) => { setEditingExpense(exp); setModal('expense'); };
  const openAddExpense = () => { setEditingExpense(null); setModal('expense'); };

  const addIncome = (rec) => {
    setState(s => ({ ...s, income: [...s.income, { ...rec, id: s.nextIid }], nextIid: s.nextIid + 1 }));
    setModal(null);
  };

  const deleteIncome = (id) => {
    if (!window.confirm('Delete this receipt?')) return;
    setState(s => ({ ...s, income: s.income.filter(r => r.id !== id) }));
  };

  const saveBudget = (alloc) => { setState(s => ({ ...s, budget: alloc })); setModal(null); };

  const saveSettings = (settings) => { setState(s => ({ ...s, settings })); };

  const saveCategories = (categories) => {
    const newBudget = { ...state.budget };
    categories.forEach(c => { if (!(c.name in newBudget)) newBudget[c.name] = 0; });
    setState(s => ({ ...s, categories, budget: newBudget }));
  };

  const importOCPFRow = (row) => {
    setState(s => ({
      ...s,
      expenses: [...s.expenses, {
        id: s.nextEid, date: row.date, vendor: row.payee, desc: row.purpose,
        cat: 'Admin', amount: row.amount, status: 'Paid', payment: 'Check', ref: '', splits: []
      }],
      nextEid: s.nextEid + 1,
    }));
    window.alert('Imported "' + row.payee + '" — ' + fmt(row.amount) + '. Assigned to Admin — reclassify as needed.');
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-left">
          <div className="campaign-badge">
            <span className="campaign-label">CAMPAIGN FINANCE</span>
            <span className="campaign-name">{state.settings.name}</span>
          </div>
        </div>
        <div className="topbar-right">
          <div className={'cash-pill ' + (coh >= 0 ? 'positive' : 'negative')}>
            <span className="pill-label">Cash on Hand</span>
            <strong>{fmt(coh)}</strong>
          </div>
          <div className="cash-pill">
            <span className="pill-label">Budget Used</span>
            <strong>{pct(paid,tb)}%</strong>
          </div>
          <div className="cash-pill">
            <span className="pill-label">Total Raised</span>
            <strong>{fmt(inc)}</strong>
          </div>
        </div>
      </header>

      <div className="layout">
        <nav className="sidebar">
          {NAV.map((item, i) => {
            if (item.section) return <div key={i} className="nav-section">{item.section}</div>;
            const badgeCount = item.badge === 'expenses' ? state.expenses.length : item.badge === 'income' ? state.income.length : null;
            return (
              <button key={item.id} className={'nav-item ' + (page === item.id ? 'active' : '')} onClick={() => setPage(item.id)}>
                <span className="nav-icon">{item.icon}</span>
                <span className="nav-label">{item.label}</span>
                {badgeCount !== null && <span className={'nav-badge ' + (item.badge === 'income' ? 'green' : '')}>{badgeCount}</span>}
              </button>
            );
          })}
          <div className="sidebar-spacer" />
          <div className="sidebar-footer">
            <div className="countdown">
              <div className="countdown-days">{daysLeft > 0 ? daysLeft : '—'}</div>
              <div className="countdown-label">days to primary</div>
              <div className="countdown-date">{primaryLabel}</div>
            </div>
          </div>
        </nav>

        <main className="content">
          {page === 'dashboard'  && <Dashboard state={state} onAddExpense={openAddExpense} onAddIncome={() => setModal('income')} onNavExpenses={() => setPage('expenses')} />}
          {page === 'budget'     && <BudgetLines state={state} onEdit={() => setModal('budget')} />}
          {page === 'cashflow'   && <CashFlow state={state} />}
          {page === 'ptg'        && <PTG />}
          {page === 'winnumber'  && <WinNumber />}
          {page === 'precincts'  && <PrecinctMap />}
          {page === 'expenses'   && <ExpenseLog state={state} onAdd={openAddExpense} onEdit={openEditExpense} onDelete={deleteExpense} />}
          {page === 'income'     && <IncomePage state={state} onAdd={() => setModal('income')} onDelete={deleteIncome} />}
          {page === 'ocpf'       && <OCPFPage state={state} onImport={importOCPFRow} />}
          {page === 'settings'   && <Settings state={state} onSave={saveSettings} onSaveCategories={saveCategories} />}
        </main>
      </div>

      {modal === 'expense' && <ExpenseModal expense={editingExpense} onSave={addExpense} onClose={() => { setModal(null); setEditingExpense(null); }} categories={state.categories} />}
      {modal === 'income'  && <IncomeModal onSave={addIncome} onClose={() => setModal(null)} />}
      {modal === 'budget'  && <BudgetModal budget={state.budget} totalBudget={state.settings.totalBudget} onSave={saveBudget} onClose={() => setModal(null)} categories={state.categories} />}
    </div>
  );
}
