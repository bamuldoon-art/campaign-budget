import { CAT_COLOR, pillClass } from './store';
import './components.css';

export function Btn({ children, variant='primary', size='md', onClick, type='button', disabled }) {
  return (
    <button
      type={type}
      className={`btn btn-${variant} btn-${size}`}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

export function MetricCard({ label, value, sub, subClass, color, pct: p }) {
  return (
    <div className={`metric-card mc-${color}`}>
      <div className="metric-label">{label}</div>
      <div className="metric-value">{value}</div>
      {sub && <div className={`metric-sub ${subClass||''}`}>{sub}</div>}
      {p !== undefined && (
        <div className="progress-mini">
          <div className="progress-mini-fill" style={{ width:`${Math.min(100,p)}%`, background:`var(--mc-${color})` }} />
        </div>
      )}
    </div>
  );
}

export function Card({ children, style }) {
  return <div className="card" style={style}>{children}</div>;
}

export function CardHeader({ title, action }) {
  return (
    <div className="card-header">
      <div className="card-title">{title}</div>
      {action && <div>{action}</div>}
    </div>
  );
}

export function CatDot({ cat }) {
  return <span className="cat-dot" style={{ background: CAT_COLOR[cat]||'#888' }} />;
}

export function Pill({ status }) {
  return <span className={`pill pill-${pillClass(status)}`}>{status}</span>;
}

export function Alert({ type='info', children }) {
  return (
    <div className={`alert alert-${type}`}>
      <span className="alert-icon">{type==='danger'?'⚠':type==='warn'?'⚑':'ℹ'}</span>
      <span>{children}</span>
    </div>
  );
}

export function EmptyState({ text }) {
  return <div className="empty-state">{text}</div>;
}

export function FieldLabel({ children }) {
  return <label className="field-label">{children}</label>;
}

export function Tag({ children }) {
  return <span className="tag">{children}</span>;
}

export function ProgressBar({ value, max, color, warn }) {
  const p = max ? Math.min(100, Math.round(value/max*100)) : 0;
  const over = value > max;
  return (
    <div className="progress-bar">
      <div
        className="progress-fill"
        style={{
          width:`${Math.min(100,p)}%`,
          background: over ? 'var(--red)' : (warn && p>80 ? 'var(--gold)' : color||'var(--navy)')
        }}
      />
    </div>
  );
}
