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

// Default weekly goals = campaign total / TOTAL_WEEKS, but each week is individually editable
function defaultWeeklyGoals(goals) {
  return {
    doors: Math.round(goals.doors / TOTAL_WEEKS),
    calls: Math.round(goals.calls / TOTAL_WEEKS),
    events: Math.round(goals.events / TOTAL_WEEKS),
    ids: Math.round(goals.ids / TOTAL_WEEKS),
  };
}

function initWeeks(goals) {
  const wg = defaultWeeklyGoals(goals || DEFAULT_GOALS);
  return Array.from({ length: TOTAL_WEEKS }, (_, i) => ({
    week: i + 1,
    doors: '', calls: '', events: '', ids: '', notes: '',
    // Per-week goals — default to even distribution, user can override
    goal_doors: wg.doors,
    goal_calls: wg.calls,
    goal_events: wg.events,
    goal_ids: wg.ids,
  }));
}

const GOAL_KEYS = [
  { key: 'doors',  label: 'Doors Knocked', color: '#c0392b' },
  { key: 'calls',  label: 'Phone Calls',   color: '#2980b9' },
  { key: 'events', label: 'Events',        color: '#27ae60' },
  { key: 'ids',    label: 'Supporter IDs', color: '#7d3c98' },
];

const STORAGE_KEY_PTG = 'campaign_ptg_v2';

function loadPTG() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PTG);
    if (raw) {
      const parsed = JSON.parse(raw);
      // Migrate old data that didn't have per-week goals
      if (parsed.weeks && !parsed.weeks[0].hasOwnProperty('goal_doors')) {
        const wg = defaultWeeklyGoals(parsed.goals || DEFAULT_GOALS);
        parsed.weeks = parsed.weeks.map(w => ({
          ...w,
          goal_doors: wg.doors, goal_calls: wg.calls,
          goal_events: wg.events, goal_ids: wg.ids,
        }));
      }
      return parsed;
    }
  } catch {}
  return { goals: DEFAULT_GOALS, weeks: initWeeks(DEFAULT_GOALS) };
}
function savePTG(data) {
  try { localStorage.setItem(STORAGE_KEY_PTG, JSON.stringify(data)); } catch {}
}

export default function PTG() {
  const [data, setData] = useState(loadPTG);
  const [editGoals, setEditGoals] = useState(false);
  const [goalDraft, setGoalDraft] = useState({ ...data.goals });
  // editingWeekGoals: null | weekIndex
  const [editingWeekGoals, setEditingWeekGoals] = useState(null);
  const [weekGoalDraft, setWeekGoalDraft] = useState(null);
  // bulk-set goals mode
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkRange, setBulkRange] = useState({ from: 1, to: TOTAL_WEEKS, doors: '', calls: '', events: '', ids: '' });

  const update = (next) => { setData(next); savePTG(next); };

  const setWeekVal = (weekIdx, field, val) => {
    const weeks = data.weeks.map((w, i) => i === weekIdx ? { ...w, [field]: val } : w);
    update({ ...data, weeks });
  };

  const saveGoals = () => {
    // When campaign goals change, optionally re-distribute weekly goals
    const newWeeks = data.weeks.map(w => ({
      ...w,
      goal_doors: Math.round(goalDraft.doors / TOTAL_WEEKS),
      goal_calls: Math.round(goalDraft.calls / TOTAL_WEEKS),
      goal_events: Math.round(goalDraft.events / TOTAL_WEEKS),
      goal_ids: Math.round(goalDraft.ids / TOTAL_WEEKS),
    }));
    update({ ...data, goals: goalDraft, weeks: newWeeks });
    setEditGoals(false);
  };

  const openWeekGoalEdit = (weekIdx) => {
    setEditingWeekGoals(weekIdx);
    setWeekGoalDraft({
      goal_doors: data.weeks[weekIdx].goal_doors,
      goal_calls: data.weeks[weekIdx].goal_calls,
      goal_events: data.weeks[weekIdx].goal_events,
      goal_ids: data.weeks[weekIdx].goal_ids,
    });
  };

  const saveWeekGoal = () => {
    const weeks = data.weeks.map((w, i) =>
      i === editingWeekGoals ? { ...w, ...weekGoalDraft } : w
    );
    update({ ...data, weeks });
    setEditingWeekGoals(null);
    setWeekGoalDraft(null);
  };

  const applyBulkGoals = () => {
    const from = parseInt(bulkRange.from) - 1;
    const to = parseInt(bulkRange.to) - 1;
    const weeks = data.weeks.map((w, i) => {
      if (i < from || i > to) return w;
      return {
        ...w,
        ...(bulkRange.doors !== '' ? { goal_doors: parseInt(bulkRange.doors)||0 } : {}),
        ...(bulkRange.calls !== '' ? { goal_calls: parseInt(bulkRange.calls)||0 } : {}),
        ...(bulkRange.events !== '' ? { goal_events: parseInt(bulkRange.events)||0 } : {}),
        ...(bulkRange.ids !== '' ? { goal_ids: parseInt(bulkRange.ids)||0 } : {}),
      };
    });
    update({ ...data, weeks });
    setBulkMode(false);
    setBulkRange({ from: 1, to: TOTAL_WEEKS, doors: '', calls: '', events: '', ids: '' });
  };

  const totals = GOAL_KEYS.reduce((acc, g) => {
    acc[g.key] = data.weeks.reduce((s, w) => s + (parseFloat(w[g.key]) || 0), 0);
    acc[`goal_${g.key}`] = data.weeks.reduce((s, w) => s + (parseInt(w[`goal_${g.key}`]) || 0), 0);
    return acc;
  }, {});

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Progress <em>to Goal</em></h1>
          <div className="page-sub">Weekly field tracking · Primary: September 15, 2026</div>
        </div>
        <div style={{ display:'flex', gap:8, alignItems:'center' }}>
          <Btn variant="secondary" size="sm" onClick={() => setBulkMode(true)}>Set week range goals</Btn>
          <Btn variant="secondary" onClick={() => { setGoalDraft({...data.goals}); setEditGoals(true); }}>Edit campaign goals</Btn>
        </div>
      </div>

      {/* Campaign goal summary cards */}
      <div className="ptg-goals-grid">
        {GOAL_KEYS.map(g => {
          const total = totals[g.key];
          const goal = data.goals[g.key];
          const p = goal ? Math.min(100, Math.round(total/goal*100)) : 0;
          const wkGoalTotal = totals[`goal_${g.key}`];
          return (
            <div key={g.key} className="ptg-goal-card">
              <div className="ptg-goal-accent" style={{ background: g.color }} />
              <div className="ptg-goal-label">{g.label}</div>
              <div className="ptg-goal-nums">
                <span className="ptg-goal-actual" style={{ color: g.color }}>{total.toLocaleString()}</span>
                <span className="ptg-goal-of"> / {goal.toLocaleString()} campaign goal</span>
              </div>
              <div style={{ marginTop: 8 }}>
                <ProgressBar value={total} max={goal} color={g.color} />
                <div style={{ display:'flex', justifyContent:'space-between', fontFamily:'var(--mono)', fontSize:10, color:'var(--text3)', marginTop:3 }}>
                  <span>{p}% of campaign goal</span>
                  <span>{wkGoalTotal.toLocaleString()} wkly goals set</span>
                </div>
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
                <th className="ptg-th-goal" style={{color:'#c0392b'}}>
                  Doors
                  <div className="ptg-wkly-goal">Actual</div>
                </th>
                <th className="ptg-th-goal" style={{color:'#c0392b',borderLeft:'none'}}>
                  Door Goal
                  <div className="ptg-wkly-goal">This week</div>
                </th>
                <th className="ptg-th-pct">%</th>
                <th className="ptg-th-goal" style={{color:'#2980b9'}}>
                  Calls
                  <div className="ptg-wkly-goal">Actual</div>
                </th>
                <th className="ptg-th-goal" style={{color:'#2980b9',borderLeft:'none'}}>
                  Call Goal
                  <div className="ptg-wkly-goal">This week</div>
                </th>
                <th className="ptg-th-pct">%</th>
                <th className="ptg-th-goal" style={{color:'#27ae60'}}>Events</th>
                <th className="ptg-th-goal" style={{color:'#7d3c98'}}>IDs</th>
                <th className="ptg-th-notes">Notes</th>
              </tr>
            </thead>
            <tbody>
              {data.weeks.map((w, i) => {
                const phase = getPhase(w.week);
                const doorGoal = parseInt(w.goal_doors) || 0;
                const callGoal = parseInt(w.goal_calls) || 0;
                const doorPct = doorGoal ? Math.round((parseFloat(w.doors)||0) / doorGoal * 100) : 0;
                const callPct = callGoal ? Math.round((parseFloat(w.calls)||0) / callGoal * 100) : 0;
                const isEditingThis = editingWeekGoals === i;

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

                    {/* Doors actual */}
                    <td>
                      <input className="ptg-input" type="number" min="0"
                        value={w.doors} onChange={e => setWeekVal(i, 'doors', e.target.value)}
                        placeholder="0" style={{ borderColor: w.doors ? '#c0392b44' : '' }} />
                    </td>

                    {/* Doors goal — editable inline */}
                    <td>
                      {isEditingThis ? (
                        <input className="ptg-input ptg-goal-input" type="number" min="0"
                          value={weekGoalDraft.goal_doors}
                          onChange={e => setWeekGoalDraft(d => ({...d, goal_doors: e.target.value}))}
                          autoFocus />
                      ) : (
                        <span
                          className="ptg-goal-display"
                          onClick={() => openWeekGoalEdit(i)}
                          title="Click to edit this week's goals"
                        >{doorGoal || '—'}</span>
                      )}
                    </td>

                    {/* Door % */}
                    <td className="ptg-pct-cell">
                      {w.doors ? <span className={`ptg-pct ${doorPct>=100?'hit':doorPct>=75?'close':''}`}>{doorPct}%</span> : '—'}
                    </td>

                    {/* Calls actual */}
                    <td>
                      <input className="ptg-input" type="number" min="0"
                        value={w.calls} onChange={e => setWeekVal(i, 'calls', e.target.value)}
                        placeholder="0" style={{ borderColor: w.calls ? '#2980b944' : '' }} />
                    </td>

                    {/* Calls goal — editable inline */}
                    <td>
                      {isEditingThis ? (
                        <input className="ptg-input ptg-goal-input" type="number" min="0"
                          value={weekGoalDraft.goal_calls}
                          onChange={e => setWeekGoalDraft(d => ({...d, goal_calls: e.target.value}))} />
                      ) : (
                        <span
                          className="ptg-goal-display"
                          onClick={() => openWeekGoalEdit(i)}
                          title="Click to edit this week's goals"
                        >{callGoal || '—'}</span>
                      )}
                    </td>

                    {/* Call % */}
                    <td className="ptg-pct-cell">
                      {w.calls ? <span className={`ptg-pct ${callPct>=100?'hit':callPct>=75?'close':''}`}>{callPct}%</span> : '—'}
                    </td>

                    {/* Events */}
                    <td>
                      {isEditingThis ? (
                        <div style={{display:'flex',flexDirection:'column',gap:2}}>
                          <input className="ptg-input" type="number" min="0"
                            value={w.events} onChange={e => setWeekVal(i, 'events', e.target.value)} placeholder="actual" />
                          <input className="ptg-input ptg-goal-input" type="number" min="0"
                            value={weekGoalDraft.goal_events}
                            onChange={e => setWeekGoalDraft(d => ({...d, goal_events: e.target.value}))} placeholder="goal" />
                        </div>
                      ) : (
                        <div style={{display:'flex',flexDirection:'column',gap:1}}>
                          <input className="ptg-input" type="number" min="0"
                            value={w.events} onChange={e => setWeekVal(i, 'events', e.target.value)} placeholder="0" />
                          <span className="ptg-goal-display small" onClick={() => openWeekGoalEdit(i)} title="Click to edit goal">
                            goal: {parseInt(w.goal_events)||0}
                          </span>
                        </div>
                      )}
                    </td>

                    {/* IDs */}
                    <td>
                      {isEditingThis ? (
                        <div style={{display:'flex',flexDirection:'column',gap:2}}>
                          <input className="ptg-input" type="number" min="0"
                            value={w.ids} onChange={e => setWeekVal(i, 'ids', e.target.value)} placeholder="actual" />
                          <input className="ptg-input ptg-goal-input" type="number" min="0"
                            value={weekGoalDraft.goal_ids}
                            onChange={e => setWeekGoalDraft(d => ({...d, goal_ids: e.target.value}))} placeholder="goal" />
                        </div>
                      ) : (
                        <div style={{display:'flex',flexDirection:'column',gap:1}}>
                          <input className="ptg-input" type="number" min="0"
                            value={w.ids} onChange={e => setWeekVal(i, 'ids', e.target.value)} placeholder="0" />
                          <span className="ptg-goal-display small" onClick={() => openWeekGoalEdit(i)} title="Click to edit goal">
                            goal: {parseInt(w.goal_ids)||0}
                          </span>
                        </div>
                      )}
                    </td>

                    {/* Notes / save button */}
                    <td>
                      {isEditingThis ? (
                        <div style={{display:'flex',gap:4,alignItems:'center'}}>
                          <Btn variant="primary" size="xs" onClick={saveWeekGoal}>Save</Btn>
                          <button className="btn btn-ghost btn-xs" onClick={() => setEditingWeekGoals(null)}>×</button>
                        </div>
                      ) : (
                        <input className="ptg-notes-input"
                          value={w.notes} onChange={e => setWeekVal(i, 'notes', e.target.value)}
                          placeholder="Notes…" />
                      )}
                    </td>
                  </tr>
                );
              })}

              {/* Totals row */}
              <tr className="ptg-totals-row">
                <td colSpan={3} style={{textAlign:'right',fontWeight:500,paddingRight:12,fontFamily:'var(--mono)',fontSize:11}}>TOTAL</td>
                <td className="ptg-td-total" style={{color:'#c0392b'}}>{totals.doors.toLocaleString()}</td>
                <td className="ptg-td-total" style={{color:'#c0392b',opacity:.6}}>{totals.goal_doors.toLocaleString()}</td>
                <td className="ptg-pct-cell">
                  <span className={`ptg-pct ${totals.doors>=data.goals.doors?'hit':''}`}>
                    {data.goals.doors ? Math.round(totals.doors/data.goals.doors*100) : 0}%
                  </span>
                </td>
                <td className="ptg-td-total" style={{color:'#2980b9'}}>{totals.calls.toLocaleString()}</td>
                <td className="ptg-td-total" style={{color:'#2980b9',opacity:.6}}>{totals.goal_calls.toLocaleString()}</td>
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
        <div style={{padding:'8px 16px',fontSize:11,color:'var(--text3)',fontFamily:'var(--mono)',borderTop:'1px solid var(--border)'}}>
          Click any goal number to edit that week's goals individually · Use "Set week range goals" to bulk-update a phase
        </div>
      </Card>

      {/* ── EDIT CAMPAIGN GOALS MODAL ── */}
      {editGoals && (
        <div className="modal-overlay" onClick={e => e.target===e.currentTarget && setEditGoals(false)}>
          <div className="modal" style={{width:420}}>
            <div className="modal-header">
              <div className="modal-title">Edit Campaign Goals</div>
              <button className="modal-close" onClick={() => setEditGoals(false)}>×</button>
            </div>
            <div className="modal-body">
              <div style={{fontSize:12,color:'var(--text3)',marginBottom:14,fontFamily:'var(--mono)'}}>
                Saving will redistribute weekly goals evenly across all {TOTAL_WEEKS} weeks.
              </div>
              {GOAL_KEYS.map(g => (
                <div key={g.key} style={{marginBottom:14}}>
                  <FieldLabel><span style={{color:g.color}}>{g.label}</span> — campaign total goal</FieldLabel>
                  <input className="form-input" type="number" min="0"
                    value={goalDraft[g.key]}
                    onChange={e => setGoalDraft(d => ({...d, [g.key]: parseInt(e.target.value)||0}))} />
                  <div style={{fontSize:11,color:'var(--text3)',marginTop:3,fontFamily:'var(--mono)'}}>
                    → Weekly pace: ~{Math.round((goalDraft[g.key]||0)/TOTAL_WEEKS)}/week
                  </div>
                </div>
              ))}
            </div>
            <div className="modal-footer">
              <Btn variant="secondary" onClick={() => setEditGoals(false)}>Cancel</Btn>
              <Btn variant="primary" onClick={saveGoals}>Save & Redistribute Weekly Goals</Btn>
            </div>
          </div>
        </div>
      )}

      {/* ── BULK WEEK RANGE GOALS MODAL ── */}
      {bulkMode && (
        <div className="modal-overlay" onClick={e => e.target===e.currentTarget && setBulkMode(false)}>
          <div className="modal" style={{width:460}}>
            <div className="modal-header">
              <div className="modal-title">Set Goals for Week Range</div>
              <button className="modal-close" onClick={() => setBulkMode(false)}>×</button>
            </div>
            <div className="modal-body">
              <div style={{fontSize:12,color:'var(--text3)',marginBottom:14}}>
                Set weekly goals for a range of weeks at once — useful for ramping up field intensity by phase. Leave a field blank to leave that goal unchanged.
              </div>
              <div className="form-row cols-2" style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginBottom:14}}>
                <div>
                  <FieldLabel>From week</FieldLabel>
                  <input className="form-input" type="number" min="1" max={TOTAL_WEEKS}
                    value={bulkRange.from} onChange={e=>setBulkRange(r=>({...r,from:e.target.value}))} />
                </div>
                <div>
                  <FieldLabel>To week</FieldLabel>
                  <input className="form-input" type="number" min="1" max={TOTAL_WEEKS}
                    value={bulkRange.to} onChange={e=>setBulkRange(r=>({...r,to:e.target.value}))} />
                </div>
              </div>
              <div style={{background:'var(--surface)',borderRadius:4,padding:14,marginBottom:4}}>
                <div style={{fontFamily:'var(--mono)',fontSize:10,letterSpacing:'.07em',textTransform:'uppercase',color:'var(--text3)',marginBottom:10}}>Weekly goal values for this range</div>
                {GOAL_KEYS.map(g => (
                  <div key={g.key} style={{marginBottom:12}}>
                    <FieldLabel><span style={{color:g.color}}>{g.label}</span> per week</FieldLabel>
                    <input className="form-input" type="number" min="0"
                      value={bulkRange[g.key]}
                      placeholder="Leave blank to keep existing"
                      onChange={e => setBulkRange(r => ({...r, [g.key]: e.target.value}))} />
                  </div>
                ))}
              </div>
              {/* Phase quick-set buttons */}
              <div style={{marginTop:12}}>
                <div style={{fontFamily:'var(--mono)',fontSize:10,color:'var(--text3)',letterSpacing:'.07em',textTransform:'uppercase',marginBottom:6}}>Quick-set a phase:</div>
                <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
                  {PHASES.map(ph => (
                    <button key={ph.name} className="btn btn-secondary btn-sm"
                      style={{borderLeft:`3px solid ${ph.color}`,fontSize:11}}
                      onClick={() => setBulkRange(r => ({...r, from:ph.weeks[0], to:ph.weeks[1]}))}>
                      {ph.name.split('—')[0].trim()} (Wks {ph.weeks[0]}–{ph.weeks[1]})
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <Btn variant="secondary" onClick={() => setBulkMode(false)}>Cancel</Btn>
              <Btn variant="primary" onClick={applyBulkGoals}>Apply to Weeks {bulkRange.from}–{bulkRange.to}</Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
