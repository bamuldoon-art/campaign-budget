import { useState } from 'react';
import { Card, CardHeader, Btn, FieldLabel, ProgressBar } from './components';
import './ptg.css';

const PHASES = [
  { name: 'Phase 1 — Building',   weeks: [1,5],   color: '#2980b9' },
  { name: 'Phase 2 — Field',      weeks: [6,12],  color: '#27ae60' },
  { name: 'Phase 3 — Intensify',  weeks: [13,21], color: '#d4a017' },
  { name: 'Phase 4 — GOTV',       weeks: [22,24], color: '#c0392b' },
];

function getPhase(week) {
  return PHASES.find(p => week >= p.weeks[0] && week <= p.weeks[1]) || PHASES[0];
}

function weekStartDate(weekNum) {
  const start = new Date('2026-04-06');
  start.setDate(start.getDate() + (weekNum - 1) * 7);
  return start;
}

function formatDateRange(weekNum) {
  const s = weekStartDate(weekNum);
  const e = new Date(s); e.setDate(e.getDate() + 6);
  const fmt = d => `${d.getMonth()+1}/${d.getDate()}`;
  return `${fmt(s)} – ${fmt(e)}`;
}

const DEFAULT_GOALS = { doors: 5000, calls: 10000, events: 60, ids: 1400 };
const TOTAL_WEEKS = 23;

function initWeeks() {
  return Array.from({ length: TOTAL_WEEKS }, (_, i) => ({
    week: i + 1,
    doors: '', calls: '', events: '', ids: '', notes: '', staff: '',
  }));
}

const GOAL_KEYS = [
  { key: 'doors',  label: 'Doors Knocked',  color: '#c0392b',  wkLabel: 'Wkly door goal' },
  { key: 'calls',  label: 'Phone Calls',    color: '#2980b9',  wkLabel: 'Wkly call goal' },
  { key: 'events', label: 'Events',         color: '#27ae60',  wkLabel: '' },
  { key: 'ids',    label: 'Supporter IDs',  color: '#7d3c98',  wkLabel: '' },
];

const STORAGE_KEY_PTG = 'campaign_ptg_v1';

function loadPTG() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PTG);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { goals: DEFAULT_GOALS, weeks: initWeeks() };
}
function savePTG(data) {
  try { localStorage.setItem(STORAGE_KEY_PTG, JSON.stringify(data)); } catch {}
}

export default function PTG() {
  const [data, setData] = useState(loadPTG);
  const [editGoals, setEditGoals] = useState(false);
  const [goalDraft, setGoalDraft] = useState({ ...data.goals });
  const [saved, setSaved] = useState(false);

  const update = (next) => { setData(next); savePTG(next); };

  const setWeekVal = (weekIdx, field, val) => {
    const weeks = data.weeks.map((w, i) => i === weekIdx ? { ...w, [field]: val } : w);
    update({ ...data, weeks });
  };

  const saveGoals = () => {
    update({ ...data, goals: goalDraft });
    setEditGoals(false);
    setSaved(true); setTimeout(() => setSaved(false), 1500);
  };

  const totals = GOAL_KEYS.reduce((acc, g) => {
    acc[g.key] = data.weeks.reduce((s, w) => s + (parseFloat(w[g.key]) || 0), 0);
    return acc;
  }, {});

  const wklyGoal = (key) => Math.round(data.goals[key] / TOTAL_WEEKS);

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Progress <em>to Goal</em></h1>
          <div className="page-sub">Weekly field tracking · Primary: September 15, 2026</div>
        </div>
        <div style={{ display:'flex', gap:8, alignItems:'center' }}>
          {saved && <span style={{fontFamily:'var(--mono)',fontSize:12,color:'var(--green2)'}}>Saved ✓</span>}
          <Btn variant="secondary" onClick={() => { setGoalDraft({...data.goals}); setEditGoals(true); }}>Edit Goals</Btn>
        </div>
      </div>

      {/* Goal summary cards */}
      <div className="ptg-goals-grid">
        {GOAL_KEYS.map(g => {
          const total = totals[g.key];
          const goal = data.goals[g.key];
          const p = goal ? Math.min(100, Math.round(total/goal*100)) : 0;
          return (
            <div key={g.key} className="ptg-goal-card">
              <div className="ptg-goal-accent" style={{ background: g.color }} />
              <div className="ptg-goal-label">{g.label}</div>
              <div className="ptg-goal-nums">
                <span className="ptg-goal-actual" style={{ color: g.color }}>{total.toLocaleString()}</span>
                <span className="ptg-goal-of"> / {goal.toLocaleString()}</span>
              </div>
              <div style={{ marginTop: 8 }}>
                <ProgressBar value={total} max={goal} color={g.color} />
                <div style={{ fontFamily:'var(--mono)', fontSize:10, color:'var(--text3)', marginTop:3, textAlign:'right' }}>{p}% of goal</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Phase legend */}
      <div className="ptg-phase-legend">
        {PHASES.map(p => (
          <span key={p.name} className="ptg-phase-chip" style={{ borderLeft: `3px solid ${p.color}` }}>
            <span style={{ color: p.color, fontWeight:500 }}>{p.name}</span>
            <span style={{ color:'var(--text3)' }}> Wks {p.weeks[0]}–{p.weeks[1]}</span>
          </span>
        ))}
      </div>

      {/* Weekly table */}
      <Card style={{ overflow:'hidden' }}>
        <div style={{ overflowX:'auto' }}>
          <table className="ptg-table">
            <thead>
              <tr>
                <th className="ptg-th-sm">Wk</th>
                <th className="ptg-th-sm">Dates</th>
                <th className="ptg-th-sm">Phase</th>
                <th className="ptg-th-goal" style={{color:'#c0392b'}}>Doors<div className="ptg-wkly-goal">Goal: {wklyGoal('doors')}/wk</div></th>
                <th className="ptg-th-pct">%</th>
                <th className="ptg-th-goal" style={{color:'#2980b9'}}>Calls<div className="ptg-wkly-goal">Goal: {wklyGoal('calls')}/wk</div></th>
                <th className="ptg-th-pct">%</th>
                <th className="ptg-th-goal" style={{color:'#27ae60'}}>Events</th>
                <th className="ptg-th-goal" style={{color:'#7d3c98'}}>IDs</th>
                <th className="ptg-th-notes">Notes</th>
              </tr>
            </thead>
            <tbody>
              {data.weeks.map((w, i) => {
                const phase = getPhase(w.week);
                const doorPct = wklyGoal('doors') ? Math.round((parseFloat(w.doors)||0) / wklyGoal('doors') * 100) : 0;
                const callPct = wklyGoal('calls') ? Math.round((parseFloat(w.calls)||0) / wklyGoal('calls') * 100) : 0;
                const isCurrentWeek = (() => {
                  const ws = weekStartDate(w.week);
                  const we = new Date(ws); we.setDate(we.getDate() + 6);
                  const now = new Date();
                  return now >= ws && now <= we;
                })();
                return (
                  <tr key={w.week} className={isCurrentWeek ? 'ptg-current-week' : i%2===0 ? 'ptg-row-even' : ''}>
                    <td className="ptg-td-week">
                      {w.week}
                      {isCurrentWeek && <span className="ptg-now-badge">NOW</span>}
                    </td>
                    <td className="ptg-td-dates">{formatDateRange(w.week)}</td>
                    <td>
                      <span className="ptg-phase-pill" style={{ color: phase.color, borderColor: phase.color + '44' }}>
                        {phase.name.split('—')[0].trim()}
                      </span>
                    </td>
                    <td>
                      <input className="ptg-input" type="number" min="0"
                        value={w.doors} onChange={e => setWeekVal(i, 'doors', e.target.value)}
                        placeholder="0" style={{ borderColor: w.doors ? '#c0392b44' : '' }} />
                    </td>
                    <td className="ptg-pct-cell">
                      {w.doors ? <span className={`ptg-pct ${doorPct>=100?'hit':doorPct>=75?'close':''}`}>{doorPct}%</span> : '—'}
                    </td>
                    <td>
                      <input className="ptg-input" type="number" min="0"
                        value={w.calls} onChange={e => setWeekVal(i, 'calls', e.target.value)}
                        placeholder="0" style={{ borderColor: w.calls ? '#2980b944' : '' }} />
                    </td>
                    <td className="ptg-pct-cell">
                      {w.calls ? <span className={`ptg-pct ${callPct>=100?'hit':callPct>=75?'close':''}`}>{callPct}%</span> : '—'}
                    </td>
                    <td>
                      <input className="ptg-input" type="number" min="0"
                        value={w.events} onChange={e => setWeekVal(i, 'events', e.target.value)}
                        placeholder="0" />
                    </td>
                    <td>
                      <input className="ptg-input" type="number" min="0"
                        value={w.ids} onChange={e => setWeekVal(i, 'ids', e.target.value)}
                        placeholder="0" />
                    </td>
                    <td>
                      <input className="ptg-notes-input"
                        value={w.notes} onChange={e => setWeekVal(i, 'notes', e.target.value)}
                        placeholder="Notes..." />
                    </td>
                  </tr>
                );
              })}
              {/* Totals row */}
              <tr className="ptg-totals-row">
                <td colSpan={3} style={{textAlign:'right',fontWeight:500,paddingRight:12}}>TOTAL</td>
                <td className="ptg-td-total" style={{color:'#c0392b'}}>{totals.doors.toLocaleString()}</td>
                <td className="ptg-pct-cell">
                  <span className={`ptg-pct ${totals.doors>=data.goals.doors?'hit':''}`}>
                    {data.goals.doors ? Math.round(totals.doors/data.goals.doors*100) : 0}%
                  </span>
                </td>
                <td className="ptg-td-total" style={{color:'#2980b9'}}>{totals.calls.toLocaleString()}</td>
                <td className="ptg-pct-cell">
                  <span className={`ptg-pct ${totals.calls>=data.goals.calls?'hit':''}`}>
                    {data.goals.calls ? Math.round(totals.calls/data.goals.calls*100) : 0}%
                  </span>
                </td>
                <td className="ptg-td-total" style={{color:'#27ae60'}}>{totals.events.toLocaleString()}</td>
                <td className="ptg-td-total" style={{color:'#7d3c98'}}>{totals.ids.toLocaleString()}</td>
                <td></td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      {/* Edit Goals Modal */}
      {editGoals && (
        <div className="modal-overlay" onClick={e => e.target===e.currentTarget && setEditGoals(false)}>
          <div className="modal" style={{width:400}}>
            <div className="modal-header">
              <div className="modal-title">Edit Campaign Goals</div>
              <button className="modal-close" onClick={() => setEditGoals(false)}>×</button>
            </div>
            <div className="modal-body">
              {GOAL_KEYS.map(g => (
                <div key={g.key} style={{marginBottom:14}}>
                  <FieldLabel><span style={{color:g.color}}>{g.label}</span> goal</FieldLabel>
                  <input className="form-input" type="number" min="0"
                    value={goalDraft[g.key]}
                    onChange={e => setGoalDraft(d => ({...d, [g.key]: parseInt(e.target.value)||0}))} />
                  <div style={{fontSize:11,color:'var(--text3)',marginTop:3,fontFamily:'var(--mono)'}}>
                    Weekly pace: ~{Math.round(goalDraft[g.key]/TOTAL_WEEKS)}/week over {TOTAL_WEEKS} weeks
                  </div>
                </div>
              ))}
            </div>
            <div className="modal-footer">
              <Btn variant="secondary" onClick={() => setEditGoals(false)}>Cancel</Btn>
              <Btn variant="primary" onClick={saveGoals}>Save Goals</Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
