import { useState, useEffect } from 'react';
import { getCats, today } from './store';
import { Btn, FieldLabel } from './components';
import './modal.css';

function ModalShell({ title, onClose, children, footer }) {
  useEffect(() => {
    const handler = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <div className="modal-title">{title}</div>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">{children}</div>
        <div className="modal-footer">{footer}</div>
      </div>
    </div>
  );
}

function FormRow({ children, cols = 2 }) {
  return <div className={`form-row fr-${cols}`}>{children}</div>;
}

function Field({ label, children }) {
  return <div><FieldLabel>{label}</FieldLabel>{children}</div>;
}

function Input({ value, onChange, type='text', placeholder, min, max, step }) {
  return (
    <input
      className="form-input"
      type={type} value={value} onChange={e => onChange(e.target.value)}
      placeholder={placeholder} min={min} max={max} step={step}
    />
  );
}

function Select({ value, onChange, options }) {
  return (
    <select className="form-input" value={value} onChange={e => onChange(e.target.value)}>
      {options.map(o => <option key={o.value||o} value={o.value||o}>{o.label||o}</option>)}
    </select>
  );
}

// ── SPLIT ROW ────────────────────────────────────────────────
function SplitRow({ split, onChange, onRemove }) {
  return (
    <div className="split-row">
      <Select value={split.cat} onChange={v => onChange({ ...split, cat: v })} options={getCats(categories)} />
      <Input type="number" value={split.pct} onChange={v => onChange({ ...split, pct: v })} placeholder="%" min="0" max="100" />
      <button className="split-remove" onClick={onRemove}>×</button>
    </div>
  );
}

// ── EXPENSE MODAL ────────────────────────────────────────────
export function ExpenseModal({ expense, onSave, onClose, categories }) {
  const isEdit = !!expense;
  const [form, setForm] = useState(expense || {
    date: today(), amount: '', vendor: '', desc: '',
    cat: 'Personnel', status: 'Planned', payment: 'Check', ref: '', splits: [],
  });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = () => {
    if (!form.amount || !form.vendor.trim()) {
      alert('Amount and vendor are required.'); return;
    }
    onSave({ ...form, amount: parseFloat(form.amount) || 0 });
  };

  const addSplit = () => set('splits', [...form.splits, { cat: 'Personnel', pct: '' }]);
  const updateSplit = (i, s) => set('splits', form.splits.map((x,j) => j===i ? s : x));
  const removeSplit = i => set('splits', form.splits.filter((_,j) => j!==i));

  return (
    <ModalShell
      title={isEdit ? 'Edit Expense' : 'Add Expense'}
      onClose={onClose}
      footer={<>
        <Btn variant="secondary" onClick={onClose}>Cancel</Btn>
        <Btn variant="primary" onClick={handleSave}>{isEdit ? 'Save Changes' : 'Add Expense'}</Btn>
      </>}
    >
      <FormRow cols={2}>
        <Field label="Date *"><Input type="date" value={form.date} onChange={v=>set('date',v)} /></Field>
        <Field label="Amount ($) *"><Input type="number" value={form.amount} onChange={v=>set('amount',v)} placeholder="0.00" step="0.01" min="0" /></Field>
      </FormRow>
      <FormRow cols={1}>
        <Field label="Vendor / Payee *"><Input value={form.vendor} onChange={v=>set('vendor',v)} placeholder="e.g. USPS, VAN, Lawrence Print Co." /></Field>
      </FormRow>
      <FormRow cols={1}>
        <Field label="Description"><Input value={form.desc} onChange={v=>set('desc',v)} placeholder="e.g. Postage for mail piece 1" /></Field>
      </FormRow>
      <FormRow cols={2}>
        <Field label="Category *">
          <Select value={form.cat} onChange={v=>set('cat',v)} options={getCats(categories)} />
        </Field>
        <Field label="Status *">
          <Select value={form.status} onChange={v=>set('status',v)} options={['Planned','Due','Paid','Overdue']} />
        </Field>
      </FormRow>
      <FormRow cols={2}>
        <Field label="Payment Method">
          <Select value={form.payment} onChange={v=>set('payment',v)} options={['Check','ACH / Wire','Credit Card','Debit Card','Cash']} />
        </Field>
        <Field label="Check # / Reference"><Input value={form.ref} onChange={v=>set('ref',v)} placeholder="Optional" /></Field>
      </FormRow>

      <div className="modal-divider" />
      <div className="split-section-label">Split across categories (optional)</div>
      {form.splits.map((s,i) => (
        <SplitRow key={i} split={s} onChange={u=>updateSplit(i,u)} onRemove={()=>removeSplit(i)} />
      ))}
      <Btn variant="secondary" size="sm" onClick={addSplit}>+ Add split</Btn>
    </ModalShell>
  );
}

// ── INCOME MODAL ─────────────────────────────────────────────
export function IncomeModal({ onSave, onClose }) {
  const [form, setForm] = useState({
    date: today(), amount: '', source: '',
    type: 'Individual Contribution', method: 'Check', notes: '',
  });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = () => {
    if (!form.amount || !form.source.trim()) {
      alert('Amount and source are required.'); return;
    }
    onSave({ ...form, amount: parseFloat(form.amount) || 0 });
  };

  return (
    <ModalShell
      title="Add Income / Receipt"
      onClose={onClose}
      footer={<>
        <Btn variant="secondary" onClick={onClose}>Cancel</Btn>
        <Btn variant="primary" onClick={handleSave}>Add Receipt</Btn>
      </>}
    >
      <FormRow cols={2}>
        <Field label="Date *"><Input type="date" value={form.date} onChange={v=>set('date',v)} /></Field>
        <Field label="Amount ($) *"><Input type="number" value={form.amount} onChange={v=>set('amount',v)} placeholder="0.00" step="0.01" min="0" /></Field>
      </FormRow>
      <FormRow cols={1}>
        <Field label="Source / Donor / Description *">
          <Input value={form.source} onChange={v=>set('source',v)} placeholder="e.g. John Smith, April fundraiser, ActBlue transfer" />
        </Field>
      </FormRow>
      <FormRow cols={2}>
        <Field label="Income Type *">
          <Select value={form.type} onChange={v=>set('type',v)} options={[
            'Individual Contribution','Small Dollar / Online','Fundraising Event',
            'In-Kind Contribution','Loan from Candidate','PAC Contribution','Transfer In','Other'
          ]} />
        </Field>
        <Field label="Method">
          <Select value={form.method} onChange={v=>set('method',v)} options={['Check','ActBlue / Online','Cash','ACH / Wire','Credit Card']} />
        </Field>
      </FormRow>
      <FormRow cols={1}>
        <Field label="Notes"><Input value={form.notes} onChange={v=>set('notes',v)} placeholder="Optional" /></Field>
      </FormRow>
    </ModalShell>
  );
}

// ── BUDGET MODAL ─────────────────────────────────────────────
export function BudgetModal({ budget, totalBudget, onSave, onClose, categories }) {
  const [alloc, setAlloc] = useState({ ...budget });
  const set = (cat, v) => setAlloc(a => ({ ...a, [cat]: parseFloat(v)||0 }));
  const total = Object.values(alloc).reduce((s,v) => s+v, 0);
  const over = total > totalBudget;

  return (
    <ModalShell
      title="Edit Budget Allocations"
      onClose={onClose}
      footer={<>
        <Btn variant="secondary" onClick={onClose}>Cancel</Btn>
        <Btn variant="primary" onClick={() => onSave(alloc)}>Save</Btn>
      </>}
    >
      <div className="budget-modal-total">
        Total campaign budget: <strong>${totalBudget.toLocaleString()}</strong>
      </div>
      {(categories||[]).map(cat => (
        <div className="budget-modal-row" key={cat}>
          <div className="budget-modal-label">
            <span className="cat-dot" style={{ background: (categories||[]).find(c=>c.name===cat)?.color || '#888' }} />
            {cat}
          </div>
          <input
            className="form-input"
            type="number" min="0" step="100"
            value={alloc[cat]||0}
            onChange={e => set(cat, e.target.value)}
            style={{ width: 140 }}
          />
        </div>
      ))}
      <div className={`budget-modal-footer-row ${over ? 'over' : ''}`}>
        <span>Total allocated</span>
        <span>${total.toLocaleString()} {over && '⚠ over budget'}</span>
      </div>
    </ModalShell>
  );
}
