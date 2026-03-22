import { useState, useMemo } from 'react';
import { BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Legend } from 'recharts';
import { PRIMARY_RESULTS, REYES_2025_MUNICIPAL, ELECTION_HISTORY } from './electionData';
import { Card, CardHeader, Btn, Alert, FieldLabel } from './components';
import './winnumber.css';

const STORAGE_KEY_WIN = 'campaign_win_v2';

const DEFAULT_TARGETS = [
  { geo:'Methuen', label:'Methuen (3 precincts)', regVoters:7271, targetPct:78, color:'#c0392b', notes:'Paulino stronghold — 75-78% in 2024' },
  { geo:'Lawrence Wa', label:'Lawrence Ward A', regVoters:4356, targetPct:52, color:'#2980b9', notes:'Paulino 50% in 2024 — mixed, Reyes ran here' },
  { geo:'Lawrence We', label:'Lawrence Ward E', regVoters:6564, targetPct:55, color:'#7d3c98', notes:'Paulino ~56% in 2024' },
  { geo:'Lawrence Wf', label:'Lawrence Ward F', regVoters:9442, targetPct:53, color:'#27ae60', notes:'Paulino ~52% in 2024, largest ward' },
];

const DEFAULT_SCENARIOS = [
  { name:'Low turnout',    turnoutPct:18, id:'low'  },
  { name:'Medium turnout', turnoutPct:22, id:'med'  },
  { name:'High turnout',   turnoutPct:27, id:'high' },
];

function loadWin() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_WIN);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { targets: DEFAULT_TARGETS, scenarios: DEFAULT_SCENARIOS, activeScenario: 'med' };
}
function saveWin(d) { try { localStorage.setItem(STORAGE_KEY_WIN, JSON.stringify(d)); } catch {} }

const TABS = [
  { id:'calculator', label:'Win Number Calculator' },
  { id:'precincts',  label:'Precinct Results' },
  { id:'reyes',      label:'Reyes 2025 Analysis' },
  { id:'history',    label:'Election History' },
];

function pctColor(v) {
  if (v >= 60) return 'var(--green2)';
  if (v >= 50) return '#2980b9';
  if (v >= 45) return 'var(--gold)';
  return 'var(--red)';
}

export default function WinNumber() {
  const [data, setData] = useState(loadWin);
  const [tab, setTab] = useState('calculator');
  const [selectedYear, setSelectedYear] = useState(2024);

  const update = d => { setData(d); saveWin(d); };

  const sc = data.scenarios.find(s => s.id === data.activeScenario) || data.scenarios[1];

  const totalReg = data.targets.reduce((s,t) => s + (parseInt(t.regVoters)||0), 0);
  const estTotal = Math.round(totalReg * sc.turnoutPct / 100);
  const winNumber = Math.floor(estTotal / 2) + 1;
  const targetVotes = data.targets.reduce((s,t) => {
    const turnout = Math.round((parseInt(t.regVoters)||0) * sc.turnoutPct/100);
    return s + Math.round(turnout * t.targetPct/100);
  }, 0);
  const margin = targetVotes - winNumber;

  const updateTarget = (idx, field, val) => {
    const targets = data.targets.map((t,i) => i===idx ? {...t,[field]:val} : t);
    update({...data, targets});
  };
  const updateScenario = (idx, field, val) => {
    const scenarios = data.scenarios.map((s,i) => i===idx ? {...s,[field]:val} : s);
    update({...data, scenarios});
  };

  // Precinct results for selected year
  const yearData = PRIMARY_RESULTS.find(r => r.year === selectedYear);
  const precinctChartData = yearData ? yearData.precincts.map(p => {
    const paulinoPct = p.total > 0 ? Math.round(p.paulino/p.total*100) : 0;
    const geo = p.precinct.includes('Methuen') ? 'Methuen' : 'Lawrence';
    return { name: p.precinct.replace('Lawrence ','').replace('Methuen ','M'), precinct: p.precinct, paulino: p.paulino, devers: p.devers, total: p.total, paulinoPct, geo };
  }) : [];

  // Year-over-year comparison by precinct
  const yoyData = useMemo(() => {
    const r22 = PRIMARY_RESULTS.find(r=>r.year===2022);
    const r24 = PRIMARY_RESULTS.find(r=>r.year===2024);
    if(!r22||!r24) return [];
    return r24.precincts.map((p24,i) => {
      const p22 = r22.precincts[i];
      const pct24 = p24.total > 0 ? Math.round(p24.paulino/p24.total*100) : 0;
      const pct22 = p22 && p22.total > 0 ? Math.round(p22.paulino/p22.total*100) : 0;
      return {
        name: p24.precinct.replace('Lawrence ','').replace('Methuen ','M'),
        precinct: p24.precinct,
        pct22, pct24,
        swing: pct24 - pct22,
        geo: p24.precinct.includes('Methuen')?'Methuen':'Lawrence',
      };
    });
  }, []);

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Win <em>Number</em></h1>
          <div className="page-sub">16th Essex District · Real precinct data from 2022 & 2024 primaries · Reyes 2025 analysis</div>
        </div>
        <div className="wn-tabs">
          {TABS.map(t => (
            <button key={t.id} className={`wn-tab ${tab===t.id?'active':''}`} onClick={()=>setTab(t.id)}>{t.label}</button>
          ))}
        </div>
      </div>

      {/* ── CALCULATOR ── */}
      {tab==='calculator' && (
        <>
          {/* Scenario selector */}
          <div className="wn-scenario-row">
            {data.scenarios.map((s,idx) => (
              <button key={s.id} className={`wn-scenario-btn ${data.activeScenario===s.id?'active':''}`}
                onClick={() => update({...data, activeScenario:s.id})}>
                <span className="wn-sc-name">{s.name}</span>
                <span className="wn-sc-pct">{s.turnoutPct}% turnout → ~{Math.round(totalReg*s.turnoutPct/100).toLocaleString()} votes</span>
              </button>
            ))}
          </div>

          {/* Win number callout */}
          <div className={`wn-callout ${margin>=0?'on-track':'behind'}`}>
            <div className="wn-callout-grid">
              <div className="wn-callout-stat">
                <div className="wn-callout-label">Registered voters</div>
                <div className="wn-callout-val">{totalReg.toLocaleString()}</div>
              </div>
              <div className="wn-callout-stat">
                <div className="wn-callout-label">Est. votes cast</div>
                <div className="wn-callout-val">{estTotal.toLocaleString()}</div>
              </div>
              <div className="wn-callout-stat wn-callout-center">
                <div className="wn-callout-label">Win number (50%+1)</div>
                <div className="wn-callout-val wn-win-num">{winNumber.toLocaleString()}</div>
              </div>
              <div className="wn-callout-stat">
                <div className="wn-callout-label">Target vote total</div>
                <div className="wn-callout-val" style={{color:margin>=0?'var(--green2)':'var(--red)'}}>{targetVotes.toLocaleString()}</div>
              </div>
              <div className="wn-callout-stat">
                <div className="wn-callout-label">Margin over win #</div>
                <div className="wn-callout-val" style={{color:margin>=0?'var(--green2)':'var(--red)'}}>{margin>=0?'+':''}{margin.toLocaleString()}</div>
              </div>
            </div>
            {margin < 0 && <div className="wn-behind-msg">⚠ Current targets fall {Math.abs(margin)} votes short. Increase target %s or turnout assumption.</div>}
          </div>

          {/* Geographic targets */}
          <div className="wn-section-header">
            <span>Geographic Targets</span>
            <span style={{fontSize:11,color:'var(--text3)',fontFamily:'var(--mono)'}}>Defaults based on 2024 primary performance</span>
          </div>
          <div className="wn-geo-grid">
            {data.targets.map((t,idx) => {
              const turnout = Math.round((parseInt(t.regVoters)||0) * sc.turnoutPct/100);
              const votes = Math.round(turnout * t.targetPct/100);
              return (
                <Card key={idx} style={{padding:0}}>
                  <div className="wn-geo-card-accent" style={{background:t.color}}/>
                  <div className="wn-geo-card-body">
                    <div className="wn-geo-header">
                      <div style={{fontWeight:500,fontSize:13}}>{t.label}</div>
                    </div>
                    <div className="wn-geo-fields">
                      <div>
                        <FieldLabel>Registered voters</FieldLabel>
                        <input className="form-input" type="number" value={t.regVoters} onChange={e=>updateTarget(idx,'regVoters',e.target.value)}/>
                      </div>
                      <div>
                        <FieldLabel>Target % of votes</FieldLabel>
                        <input className="form-input" type="number" min="0" max="100" value={t.targetPct} onChange={e=>updateTarget(idx,'targetPct',e.target.value)}/>
                      </div>
                    </div>
                    <div style={{marginBottom:8}}>
                      <input className="form-input" style={{fontSize:12}} value={t.notes} onChange={e=>updateTarget(idx,'notes',e.target.value)} placeholder="Notes..."/>
                    </div>
                    <div className="wn-geo-result">
                      <span style={{color:'var(--text3)',fontSize:12}}>~{turnout.toLocaleString()} turn out → </span>
                      <strong style={{color:t.color,fontFamily:'var(--mono)',fontSize:15}}>{votes.toLocaleString()} votes</strong>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Chart */}
          <Card style={{marginTop:16}}>
            <div style={{padding:'16px 20px'}}>
              <div className="chart-title" style={{fontFamily:'var(--mono)',fontSize:11,letterSpacing:'.06em',textTransform:'uppercase',color:'var(--text3)',marginBottom:12}}>
                Projected votes by area vs. win number
              </div>
              <ResponsiveContainer width="100%" height={190}>
                <BarChart data={data.targets.map(t=>{const tv=Math.round(Math.round((parseInt(t.regVoters)||0)*sc.turnoutPct/100)*t.targetPct/100);return{name:t.label.split(' ').slice(0,2).join(' '),votes:tv,color:t.color};})} margin={{top:14,right:20,bottom:0,left:-10}}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0ede8" vertical={false}/>
                  <XAxis dataKey="name" tick={{fontSize:10,fill:'var(--text3)'}} axisLine={false} tickLine={false}/>
                  <YAxis tick={{fontSize:10,fill:'var(--text3)'}} axisLine={false} tickLine={false}/>
                  <Tooltip formatter={(v)=>[v.toLocaleString(),'Target votes']}/>
                  <ReferenceLine y={winNumber} stroke="#c0392b" strokeDasharray="4 3" label={{value:`Win # ${winNumber.toLocaleString()}`,position:'insideTopRight',fontSize:10,fill:'#c0392b'}}/>
                  <Bar dataKey="votes" radius={[3,3,0,0]} label={{position:'top',fontSize:10,fontFamily:'monospace',fill:'var(--text2)',formatter:v=>v.toLocaleString()}}>
                    {data.targets.map((t,i)=><Cell key={i} fill={t.color}/>)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Scenario editor */}
          <div className="wn-section-header" style={{marginTop:16}}><span>Turnout Scenarios</span></div>
          <Card>
            <table className="data-table">
              <thead><tr><th>Scenario</th><th>Turnout %</th><th>Est. Votes</th><th>Win Number</th><th></th></tr></thead>
              <tbody>
                {data.scenarios.map((s,idx) => {
                  const est = Math.round(totalReg*(s.turnoutPct/100));
                  const wn = Math.floor(est/2)+1;
                  return (
                    <tr key={s.id} className={data.activeScenario===s.id?'wn-active-scenario-row':''}>
                      <td><input className="form-input" style={{fontSize:13}} value={s.name} onChange={e=>{const sc=[...data.scenarios];sc[idx]={...sc[idx],name:e.target.value};update({...data,scenarios:sc});}}/></td>
                      <td><input className="form-input" type="number" min="1" max="100" style={{fontSize:13,width:70}} value={s.turnoutPct} onChange={e=>{const sc=[...data.scenarios];sc[idx]={...sc[idx],turnoutPct:parseFloat(e.target.value)||0};update({...data,scenarios:sc});}}/></td>
                      <td style={{fontFamily:'var(--mono)',fontSize:13}}>{est.toLocaleString()}</td>
                      <td style={{fontFamily:'var(--mono)',fontSize:13,fontWeight:500,color:'var(--red)'}}>{wn.toLocaleString()}</td>
                      <td style={{textAlign:'right'}}><Btn variant={data.activeScenario===s.id?'navy':'secondary'} size="xs" onClick={()=>update({...data,activeScenario:s.id})}>{data.activeScenario===s.id?'Active':'Use'}</Btn></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
        </>
      )}

      {/* ── PRECINCT RESULTS ── */}
      {tab==='precincts' && (
        <>
          <div style={{display:'flex',gap:8,marginBottom:16,alignItems:'center'}}>
            <span style={{fontSize:12,color:'var(--text3)'}}>Election year:</span>
            {[2022,2024].map(y=>(
              <button key={y} className={`wn-tab ${selectedYear===y?'active':''}`} onClick={()=>setSelectedYear(y)}>{y}</button>
            ))}
          </div>

          {yearData && (
            <>
              {/* Summary */}
              <div className="wn-callout on-track" style={{marginBottom:16}}>
                <div className="wn-callout-grid">
                  <div className="wn-callout-stat">
                    <div className="wn-callout-label">Total votes cast</div>
                    <div className="wn-callout-val">{yearData.totals.total.toLocaleString()}</div>
                  </div>
                  <div className="wn-callout-stat wn-callout-center">
                    <div className="wn-callout-label">Paulino total</div>
                    <div className="wn-callout-val" style={{color:'var(--green2)'}}>{yearData.totals.paulino.toLocaleString()}</div>
                  </div>
                  <div className="wn-callout-stat">
                    <div className="wn-callout-label">Paulino %</div>
                    <div className="wn-callout-val" style={{color:'var(--green2)'}}>{Math.round(yearData.totals.paulino/yearData.totals.total*100)}%</div>
                  </div>
                  <div className="wn-callout-stat">
                    <div className="wn-callout-label">Devers total</div>
                    <div className="wn-callout-val" style={{color:'var(--text3)'}}>{yearData.totals.devers.toLocaleString()}</div>
                  </div>
                  <div className="wn-callout-stat">
                    <div className="wn-callout-label">Margin</div>
                    <div className="wn-callout-val" style={{color:'var(--green2)'}}>+{(yearData.totals.paulino-yearData.totals.devers).toLocaleString()}</div>
                  </div>
                </div>
              </div>

              {/* Precinct table */}
              <Card style={{marginBottom:16,overflow:'hidden'}}>
                <table className="data-table">
                  <thead><tr>
                    <th>Precinct</th><th>Area</th>
                    <th style={{textAlign:'right'}}>Paulino</th>
                    <th style={{textAlign:'right'}}>Devers</th>
                    <th style={{textAlign:'right'}}>Total</th>
                    <th style={{textAlign:'right'}}>Paulino %</th>
                    <th style={{textAlign:'right'}}>Margin</th>
                  </tr></thead>
                  <tbody>
                    {yearData.precincts.map((p,i) => {
                      const pct = p.total > 0 ? Math.round(p.paulino/p.total*100) : 0;
                      const margin = p.paulino - p.devers;
                      const geo = p.precinct.includes('Methuen') ? 'Methuen' : 'Lawrence';
                      return (
                        <tr key={p.precinct} style={{background:i%2===0?'var(--surface)':'white'}}>
                          <td style={{fontWeight:500}}>{p.precinct}</td>
                          <td><span style={{fontFamily:'var(--mono)',fontSize:10,padding:'2px 6px',borderRadius:2,background:geo==='Methuen'?'#fde8e8':'#e8f0fb',color:geo==='Methuen'?'#c0392b':'#2980b9'}}>{geo}</span></td>
                          <td className="mono" style={{textAlign:'right',color:'var(--green2)',fontWeight:500}}>{p.paulino}</td>
                          <td className="mono" style={{textAlign:'right',color:'var(--text3)'}}>{p.devers}</td>
                          <td className="mono" style={{textAlign:'right'}}>{p.total}</td>
                          <td style={{textAlign:'right'}}>
                            <span style={{fontFamily:'var(--mono)',fontSize:12,fontWeight:500,color:pctColor(pct),background:pctColor(pct)+'15',padding:'2px 7px',borderRadius:2}}>{pct}%</span>
                          </td>
                          <td className="mono" style={{textAlign:'right',color:margin>=0?'var(--green2)':'var(--red)',fontWeight:500}}>
                            {margin>=0?'+':''}{margin}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </Card>

              {/* Bar chart */}
              <Card>
                <div style={{padding:'16px 20px'}}>
                  <div className="chart-title" style={{fontFamily:'var(--mono)',fontSize:11,letterSpacing:'.06em',textTransform:'uppercase',color:'var(--text3)',marginBottom:12}}>
                    Paulino % by precinct — {selectedYear}
                  </div>
                  <ResponsiveContainer width="100%" height={210}>
                    <BarChart data={precinctChartData} margin={{top:14,right:10,bottom:0,left:-15}}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0ede8" vertical={false}/>
                      <XAxis dataKey="name" tick={{fontSize:9,fill:'var(--text3)'}} axisLine={false} tickLine={false}/>
                      <YAxis domain={[0,100]} tick={{fontSize:9,fill:'var(--text3)'}} axisLine={false} tickLine={false} tickFormatter={v=>v+'%'}/>
                      <ReferenceLine y={50} stroke="#c0392b" strokeDasharray="3 3" label={{value:'50%',position:'right',fontSize:9,fill:'#c0392b'}}/>
                      <Tooltip formatter={(v,n)=>[v.toLocaleString(),n==='paulinoPct'?'Paulino %':n]}/>
                      <Bar dataKey="paulinoPct" radius={[2,2,0,0]} name="Paulino %" label={{position:'top',fontSize:9,fill:'var(--text2)',formatter:v=>v+'%'}}>
                        {precinctChartData.map((d,i)=><Cell key={i} fill={d.geo==='Methuen'?'#c0392b':'#2980b9'}/>)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              {/* YOY Comparison */}
              {selectedYear===2024 && (
                <Card style={{marginTop:16}}>
                  <div style={{padding:'16px 20px'}}>
                    <div className="chart-title" style={{fontFamily:'var(--mono)',fontSize:11,letterSpacing:'.06em',textTransform:'uppercase',color:'var(--text3)',marginBottom:12}}>
                      Paulino % swing: 2022 → 2024 by precinct
                    </div>
                    <div style={{overflowX:'auto'}}>
                      <table className="data-table" style={{minWidth:600}}>
                        <thead><tr>
                          <th>Precinct</th><th style={{textAlign:'right'}}>2022 %</th>
                          <th style={{textAlign:'right'}}>2024 %</th>
                          <th style={{textAlign:'right'}}>Swing</th>
                          <th>Trend</th>
                        </tr></thead>
                        <tbody>
                          {yoyData.map((p,i) => (
                            <tr key={p.precinct} style={{background:i%2===0?'var(--surface)':'white'}}>
                              <td style={{fontWeight:500}}>{p.precinct}</td>
                              <td className="mono" style={{textAlign:'right',color:pctColor(p.pct22)}}>{p.pct22}%</td>
                              <td className="mono" style={{textAlign:'right',color:pctColor(p.pct24),fontWeight:500}}>{p.pct24}%</td>
                              <td className="mono" style={{textAlign:'right',fontWeight:500,color:p.swing>=0?'var(--green2)':'var(--red)'}}>{p.swing>=0?'+':''}{p.swing}pp</td>
                              <td style={{fontSize:12}}>{p.swing>=5?'↑ Strong gain':p.swing>=0?'→ Held':p.swing>=-5?'↓ Slight drop':'↓↓ Lost ground'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </Card>
              )}
            </>
          )}
        </>
      )}

      {/* ── REYES 2025 ANALYSIS ── */}
      {tab==='reyes' && (
        <>
          <Alert type="warn">
            Celina Reyes ran for Lawrence City Council At-Large in November 2025 and placed 2nd city-wide with 22.99% of votes (5,310 votes out of 11,379 cast). This is a key data point — it shows her baseline support in the Lawrence precincts that overlap the 16th Essex District.
          </Alert>
          <div className="wn-callout on-track" style={{marginBottom:16}}>
            <div className="wn-callout-grid">
              <div className="wn-callout-stat">
                <div className="wn-callout-label">Reyes city-wide votes</div>
                <div className="wn-callout-val">{REYES_2025_MUNICIPAL.citywide.reyes.toLocaleString()}</div>
              </div>
              <div className="wn-callout-stat wn-callout-center">
                <div className="wn-callout-label">City-wide %</div>
                <div className="wn-callout-val">{REYES_2025_MUNICIPAL.citywide.pct}%</div>
              </div>
              <div className="wn-callout-stat">
                <div className="wn-callout-label">Total Lawrence votes</div>
                <div className="wn-callout-val">{REYES_2025_MUNICIPAL.citywide.total.toLocaleString()}</div>
              </div>
              <div className="wn-callout-stat">
                <div className="wn-callout-label">District wards (A/E/F) avg</div>
                <div className="wn-callout-val" style={{color:'var(--gold)'}}>~45%</div>
              </div>
              <div className="wn-callout-stat">
                <div className="wn-callout-label">Placed</div>
                <div className="wn-callout-val">2nd of 5</div>
              </div>
            </div>
          </div>

          {/* Ward breakdown */}
          <div className="wn-section-header"><span>Performance in District-Relevant Lawrence Wards (A, E, F)</span></div>
          <Card style={{marginBottom:16}}>
            <table className="data-table">
              <thead><tr>
                <th>Ward</th><th style={{textAlign:'right'}}>Reyes Votes</th>
                <th style={{textAlign:'right'}}>Total Votes</th>
                <th style={{textAlign:'right'}}>Reyes %</th>
                <th>Note</th>
              </tr></thead>
              <tbody>
                {REYES_2025_MUNICIPAL.wardTotals.map((w,i) => (
                  <tr key={w.ward} style={{background:i%2===0?'var(--surface)':'white'}}>
                    <td style={{fontWeight:500}}>{w.ward}</td>
                    <td className="mono" style={{textAlign:'right',fontWeight:500}}>{w.reyes.toLocaleString()}</td>
                    <td className="mono" style={{textAlign:'right'}}>{w.total.toLocaleString()}</td>
                    <td style={{textAlign:'right'}}>
                      <span style={{fontFamily:'var(--mono)',fontSize:12,fontWeight:500,color:'var(--gold)',background:'#fef9ec',padding:'2px 7px',borderRadius:2}}>{w.pct}%</span>
                    </td>
                    <td style={{fontSize:12,color:'var(--text3)'}}>{w.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          {/* Strategic implications */}
          <Card>
            <CardHeader title="Strategic implications for 2026" />
            <div style={{padding:'14px 20px'}}>
              {[
                { label:'Reyes has ~45% name ID in district Lawrence wards', detail:'She ran competitively in Wards A, E, and F. These overlap heavily with the 16th Essex precincts. This is not a soft challenger.', color:'var(--red)' },
                { label:'Paulino won Wards A, E, F in both 2022 and 2024', detail:'But 2022 margins were thin (Paulino lost several Lawrence precincts). 2024 showed improvement. The 2025 Reyes result suggests Lawrence will be a fight.', color:'var(--gold)' },
                { label:'Methuen remains the firewall', detail:'Paulino ran 75-78% in Methuen precincts (3, 7, 13a) in 2024. These are pure Paulino territory. Protecting them is the first imperative.', color:'var(--green2)' },
                { label:'Target: Improve Lawrence to 55%+', detail:'Paulino got ~50-53% in Lawrence precincts in 2024. With Reyes running an organized campaign, holding 53%+ in Lawrence is the target. Any precinct below 50% is a problem.', color:'#2980b9' },
                { label:'Municipal turnout ≠ primary turnout', detail:'The November 2025 election drew 11,379 Lawrence voters. State rep dem primaries draw 2,500-3,000 district-wide. The lower-info, lower-turnout primary environment slightly favors the incumbent with existing VAN support scores.', color:'#7d3c98' },
              ].map((item,i) => (
                <div key={i} style={{display:'flex',gap:12,padding:'10px 0',borderBottom:i<4?'1px solid var(--surface2)':'none'}}>
                  <div style={{width:4,borderRadius:2,background:item.color,flexShrink:0}}/>
                  <div>
                    <div style={{fontWeight:500,fontSize:13,marginBottom:3}}>{item.label}</div>
                    <div style={{fontSize:12,color:'var(--text2)',lineHeight:1.6}}>{item.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}

      {/* ── ELECTION HISTORY ── */}
      {tab==='history' && (
        <>
          <Card style={{marginBottom:16}}>
            <table className="data-table">
              <thead><tr>
                <th>Election</th><th>Type</th>
                <th style={{textAlign:'right'}}>Total Votes</th>
                <th style={{textAlign:'right'}}>Paulino Votes</th>
                <th style={{textAlign:'right'}}>Paulino %</th>
                <th>Opponent</th><th>Notes</th>
              </tr></thead>
              <tbody>
                {ELECTION_HISTORY.map((e,i) => (
                  <tr key={i} style={{background:i%2===0?'var(--surface)':'white'}}>
                    <td style={{fontWeight:500,fontFamily:'var(--mono)',fontSize:12}}>{e.year}</td>
                    <td style={{fontSize:11,color:'var(--text3)'}}>{e.type}</td>
                    <td className="mono" style={{textAlign:'right'}}>{e.totalVotes.toLocaleString()}</td>
                    <td className="mono" style={{textAlign:'right',fontWeight:500,color:e.winner?'var(--green2)':'var(--text3)'}}>{e.paulinoVotes>0?e.paulinoVotes.toLocaleString():'—'}</td>
                    <td style={{textAlign:'right'}}>
                      {e.paulinoPct > 0 ? (
                        <span style={{fontFamily:'var(--mono)',fontSize:12,fontWeight:500,color:pctColor(e.paulinoPct),background:pctColor(e.paulinoPct)+'15',padding:'2px 7px',borderRadius:2}}>{e.paulinoPct}%</span>
                      ) : '—'}
                    </td>
                    <td style={{fontSize:12,color:'var(--text2)'}}>{e.opponent}</td>
                    <td style={{fontSize:11,color:'var(--text3)'}}>{e.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          {/* Turnout trend chart */}
          <Card>
            <div style={{padding:'16px 20px'}}>
              <div className="chart-title" style={{fontFamily:'var(--mono)',fontSize:11,letterSpacing:'.06em',textTransform:'uppercase',color:'var(--text3)',marginBottom:12}}>
                Paulino vs. Devers by precinct — 2022 vs. 2024
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={yoyData} margin={{top:10,right:10,bottom:0,left:-15}}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0ede8" vertical={false}/>
                  <XAxis dataKey="name" tick={{fontSize:9,fill:'var(--text3)'}} axisLine={false} tickLine={false}/>
                  <YAxis domain={[0,100]} tick={{fontSize:9,fill:'var(--text3)'}} axisLine={false} tickLine={false} tickFormatter={v=>v+'%'}/>
                  <ReferenceLine y={50} stroke="#c0392b" strokeDasharray="3 3"/>
                  <Tooltip formatter={(v,n)=>[v+'%',n]}/>
                  <Bar dataKey="pct22" fill="#cdd8e8" radius={[2,2,0,0]} name="2022 Paulino %"/>
                  <Bar dataKey="pct24" fill="#0d1b2a" radius={[2,2,0,0]} name="2024 Paulino %"/>
                </BarChart>
              </ResponsiveContainer>
              <div style={{display:'flex',gap:16,marginTop:8,justifyContent:'center'}}>
                <span style={{display:'flex',alignItems:'center',gap:5,fontSize:11,color:'var(--text3)'}}><span style={{width:12,height:12,borderRadius:2,background:'#cdd8e8',display:'inline-block'}}/> 2022</span>
                <span style={{display:'flex',alignItems:'center',gap:5,fontSize:11,color:'var(--text3)'}}><span style={{width:12,height:12,borderRadius:2,background:'#0d1b2a',display:'inline-block'}}/> 2024</span>
              </div>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
