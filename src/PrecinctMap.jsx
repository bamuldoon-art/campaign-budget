import { useState, useRef } from 'react';
import { BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { PRECINCT_DATA, DISTRICT_TOTALS } from './precinctData';
import { Card, CardHeader, Btn, Alert, FieldLabel } from './components';
import './precinctmap.css';

const GEO_COLOR = { Lawrence: '#2980b9', Methuen: '#c0392b' };

function Swatch({ pct, lo='#f5f4f0', hi }) {
  const p = Math.min(1, pct / 100);
  const lerp = (a, b) => Math.round(parseInt(a,16) + (parseInt(b,16)-parseInt(a,16))*p).toString(16).padStart(2,'0');
  const parse = c => [c.slice(1,3),c.slice(3,5),c.slice(5,7)];
  const [lr,lg,lb] = parse(lo); const [hr,hg,hb] = parse(hi);
  return <span className="pm-swatch" style={{ background:`#${lerp(lr,hr)}${lerp(lg,hg)}${lerp(lb,hb)}` }}>{pct}%</span>;
}

function MiniBar({ data, keys, colors, maxVal }) {
  return (
    <div className="pm-mini-bars">
      {keys.map((k,i) => (
        <div key={k.key} className="pm-mini-bar-row">
          <span className="pm-mini-bar-label">{k.label}</span>
          <div className="pm-mini-bar-track">
            <div className="pm-mini-bar-fill" style={{ width:`${maxVal?(data[k.key]/maxVal*100):0}%`, background:colors[i] }} />
          </div>
          <span className="pm-mini-bar-val">{data[k.key]?.toLocaleString()}</span>
        </div>
      ))}
    </div>
  );
}

const TABS = [
  { id:'overview',  label:'Overview' },
  { id:'support',   label:'Support Scores' },
  { id:'turnout',   label:'Turnout' },
  { id:'demo',      label:'Demographics' },
  { id:'import',    label:'Import / Update' },
];

function parseCSV(text) {
  const lines = text.trim().split('\n').filter(Boolean);
  const sep = lines[0].includes('\t') ? '\t' : ',';
  const headers = lines[0].split(sep).map(h => h.trim().toLowerCase().replace(/\s+/g,'_').replace(/[^a-z0-9_]/g,''));
  return lines.slice(1).map(line => {
    const vals = line.split(sep);
    const row = {};
    headers.forEach((h,i) => {
      const v = (vals[i]||'').trim().replace(/^"|"$/g,'');
      row[h] = isNaN(v)||v==='' ? v : parseFloat(v);
    });
    return row;
  }).filter(r => Object.values(r).some(v=>v!==''));
}

const STORAGE_KEY = 'campaign_precincts_v2';

function loadPrecincts() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return PRECINCT_DATA;
}
function savePrecincts(d) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(d)); } catch {}
}

export default function PrecinctMap() {
  const [precincts, setPrecincts] = useState(loadPrecincts);
  const [tab, setTab] = useState('overview');
  const [sortCol, setSortCol] = useState('precinct');
  const [sortDir, setSortDir] = useState(1);
  const [filterGeo, setFilterGeo] = useState('');
  const [csvText, setCsvText] = useState('');
  const [parseError, setParseError] = useState('');
  const fileRef = useRef();

  const update = d => { setPrecincts(d); savePrecincts(d); };
  const resetToDefault = () => { if(window.confirm('Reset to default data from uploaded files?')) update(PRECINCT_DATA); };

  const filtered = precincts
    .filter(p => !filterGeo || p.geo === filterGeo || p.precinct.toLowerCase().includes(filterGeo.toLowerCase()))
    .sort((a,b) => {
      const av=a[sortCol], bv=b[sortCol];
      if(av==null) return 1; if(bv==null) return -1;
      return (typeof av==='number' ? av-bv : String(av).localeCompare(String(bv)))*sortDir;
    });

  const toggleSort = col => { sortCol===col ? setSortDir(d=>-d) : (setSortCol(col),setSortDir(1)); };
  const sortArrow = col => sortCol===col ? (sortDir===1?'↑':'↓') : '';

  // District totals from current data
  const totReg = precincts.reduce((s,p)=>s+p.total_voters,0);
  const totDPV = precincts.reduce((s,p)=>s+p.dem_primary_voters,0);
  const totS1 = precincts.reduce((s,p)=>s+p.van_1,0);
  const totS2 = precincts.reduce((s,p)=>s+p.van_2,0);
  const totHisp = precincts.reduce((s,p)=>s+p.hisp_total,0);
  const totWhite = precincts.reduce((s,p)=>s+p.white_total,0);

  const handleFile = e => {
    const file = e.target.files?.[0];
    if(!file) return;
    const reader = new FileReader();
    reader.onload = ev => setCsvText(ev.target.result);
    reader.readAsText(file);
  };

  const importCSV = () => {
    try {
      const rows = parseCSV(csvText);
      if(!rows.length) { setParseError('No data rows found.'); return; }
      update(rows);
      setParseError(''); setCsvText(''); setTab('overview');
    } catch(err) { setParseError('Parse error: '+err.message); }
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Precinct <em>Demographics</em></h1>
          <div className="page-sub">16th Essex District · {precincts.length} precincts · {totReg.toLocaleString()} total registered voters</div>
        </div>
        <div style={{display:'flex',gap:6}}>
          {filterGeo ? <Btn variant="secondary" size="sm" onClick={()=>setFilterGeo('')}>All areas</Btn> : null}
          <Btn variant="secondary" size="sm" onClick={()=>setFilterGeo('Lawrence')}>Lawrence only</Btn>
          <Btn variant="secondary" size="sm" onClick={()=>setFilterGeo('Methuen')}>Methuen only</Btn>
        </div>
      </div>

      {/* District summary stats */}
      <div className="pm-stats-row">
        <div className="pm-stat">
          <div className="pm-stat-label">Total registered</div>
          <div className="pm-stat-val">{totReg.toLocaleString()}</div>
          <div className="pm-stat-sub">11 Lawrence · 3 Methuen precincts</div>
        </div>
        <div className="pm-stat">
          <div className="pm-stat-label">Dem primary voters (3 cycles)</div>
          <div className="pm-stat-val">{totDPV.toLocaleString()}</div>
          <div className="pm-stat-sub">{Math.round(totDPV/totReg*100)}% of registered</div>
        </div>
        <div className="pm-stat">
          <div className="pm-stat-label">VAN scores 1+2 — all voters</div>
          <div className="pm-stat-val" style={{color:'var(--green2)'}}>{(totS1+totS2).toLocaleString()}</div>
          <div className="pm-stat-sub">{Math.round((totS1+totS2)/totReg*100)}% of all voters</div>
        </div>
        <div className="pm-stat">
          <div className="pm-stat-label">Likely Hispanic (all bands)</div>
          <div className="pm-stat-val">{totHisp.toLocaleString()}</div>
          <div className="pm-stat-sub">{Math.round(totHisp/totReg*100)}% of district · all 4 bands</div>
        </div>
        <div className="pm-stat">
          <div className="pm-stat-label">Avg Dem primary turnout</div>
          <div className="pm-stat-val">{Math.round(totDPV/totReg*100)}%</div>
          <div className="pm-stat-sub">range: 12%–24% by precinct</div>
        </div>
      </div>

      {/* Tab bar */}
      <div className="wn-tabs" style={{marginBottom:16}}>
        {TABS.map(t=>(
          <button key={t.id} className={`wn-tab ${tab===t.id?'active':''}`} onClick={()=>setTab(t.id)}>{t.label}</button>
        ))}
      </div>

      {/* ── OVERVIEW TAB ── */}
      {tab==='overview' && (
        <Card style={{overflow:'hidden'}}>
          <div style={{overflowX:'auto'}}>
            <table className="data-table pm-table">
              <thead>
                <tr>
                  <th onClick={()=>toggleSort('precinct')} style={{cursor:'pointer'}}>Precinct {sortArrow('precinct')}</th>
                  <th onClick={()=>toggleSort('geo')} style={{cursor:'pointer'}}>Area {sortArrow('geo')}</th>
                  <th onClick={()=>toggleSort('total_voters')} style={{cursor:'pointer',textAlign:'right'}}>Reg. Voters {sortArrow('total_voters')}</th>
                  <th onClick={()=>toggleSort('dem_primary_voters')} style={{cursor:'pointer',textAlign:'right'}}>Dem Primary Voters {sortArrow('dem_primary_voters')}</th>
                  <th onClick={()=>toggleSort('dem_primary_turnout_pct')} style={{cursor:'pointer',textAlign:'right'}}>Turnout % {sortArrow('dem_primary_turnout_pct')}</th>
                  <th onClick={()=>toggleSort('hisp_pct')} style={{cursor:'pointer',textAlign:'right'}}>Hisp % (all bands) {sortArrow('hisp_pct')}</th>
                  <th onClick={()=>toggleSort('white_pct')} style={{cursor:'pointer',textAlign:'right'}}>White % (all bands) {sortArrow('white_pct')}</th>
                  <th onClick={()=>toggleSort('dem_pct')} style={{cursor:'pointer',textAlign:'right'}}>Dem % {sortArrow('dem_pct')}</th>
                  <th onClick={()=>toggleSort('van_fav_pct')} style={{cursor:'pointer',textAlign:'right'}}>VAN 1+2 % {sortArrow('van_fav_pct')}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p,i) => (
                  <tr key={p.precinct} className={i%2===0?'pm-row-even':''}>
                    <td style={{fontWeight:500}}>{p.precinct}</td>
                    <td><span className="pm-geo-badge" style={{color:GEO_COLOR[p.geo],background:GEO_COLOR[p.geo]+'18'}}>{p.geo}</span></td>
                    <td className="mono" style={{textAlign:'right'}}>{p.total_voters.toLocaleString()}</td>
                    <td className="mono" style={{textAlign:'right'}}>{p.dem_primary_voters.toLocaleString()}</td>
                    <td style={{textAlign:'right'}}><Swatch pct={p.dem_primary_turnout_pct} hi="27ae60" /></td>
                    <td style={{textAlign:'right'}}><Swatch pct={p.hisp_pct} hi="2980b9" /></td>
                    <td style={{textAlign:'right'}}><Swatch pct={p.white_pct} hi="717d7e" /></td>
                    <td style={{textAlign:'right'}}><Swatch pct={p.dem_pct} hi="0d1b2a" /></td>
                    <td style={{textAlign:'right'}}><Swatch pct={p.van_fav_pct} hi="27ae60" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* ── SUPPORT SCORES TAB ── */}
      {tab==='support' && (
        <>
          <Alert type="info">
            VAN canvasser support scores (1–5) for <strong>all registered voters</strong>. Score 1 = Strong support, 5 = Strongly against. "Unknown" means no score on file — these are canvass and phone bank targets.
          </Alert>
          <div className="pm-cards-grid">
            {filtered.map(p => {
              const scored = p.van_1+p.van_2+p.van_3+p.van_4+p.van_5;
              const favorable = p.van_1+p.van_2;
              return (
                <div key={p.precinct} className="pm-card">
                  <div className="pm-card-header" style={{borderLeftColor:GEO_COLOR[p.geo]}}>
                    <div>
                      <div className="pm-card-name">{p.precinct}</div>
                      <div style={{fontSize:11,color:'var(--text3)',fontFamily:'var(--mono)',marginTop:2}}>{p.total_voters.toLocaleString()} voters · {p.van_unknown.toLocaleString()} unscored</div>
                    </div>
                    <div style={{textAlign:'right'}}>
                      <div style={{fontFamily:'var(--mono)',fontSize:20,fontWeight:500,color:'var(--green2)'}}>{p.van_fav_pct}%</div>
                      <div style={{fontSize:10,color:'var(--text3)',fontFamily:'var(--mono)'}}>VAN score 1+2</div>
                    </div>
                  </div>
                  <div style={{padding:'10px 14px'}}>
                    {/* Score bars */}
                    {[
                      {label:'1 — Strong support', val:p.van_1, color:'#27ae60'},
                      {label:'2 — Lean support',   val:p.van_2, color:'#82c89e'},
                      {label:'3 — Undecided',      val:p.van_3, color:'#d4a017'},
                      {label:'4 — Lean away',      val:p.van_4, color:'#e07b50'},
                      {label:'5 — Away',            val:p.van_5, color:'#c0392b'},
                    ].map(s => (
                      <div key={s.label} className="pm-score-row">
                        <span className="pm-score-label">{s.label}</span>
                        <div className="pm-score-track">
                          <div className="pm-score-fill" style={{width:`${scored?s.val/scored*100:0}%`,background:s.color}} />
                        </div>
                        <span className="pm-score-num">{s.val.toLocaleString()}</span>
                      </div>
                    ))}
                    <div className="pm-card-footer-note">
                      Dem primary VAN 1+2: <strong style={{color:'var(--green2)'}}>{p.dp_van_fav_pct}%</strong>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {/* Chart comparison */}
          <Card style={{marginTop:16}}>
            <div style={{padding:'16px 20px'}}>
              <div className="chart-title" style={{fontFamily:'var(--mono)',fontSize:11,letterSpacing:'.06em',textTransform:'uppercase',color:'var(--text3)',marginBottom:12}}>
                VAN support score 1+2 % by precinct — all voters vs. dem primary voters only
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={filtered.map(p=>({name:p.precinct.replace('Lawrence ','').replace('Methuen ','M'), all:p.van_fav_pct, dp:p.dp_van_fav_pct, geo:p.geo}))} margin={{top:0,right:10,bottom:0,left:-15}}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0ede8" vertical={false}/>
                  <XAxis dataKey="name" tick={{fontSize:9,fill:'var(--text3)'}} axisLine={false} tickLine={false}/>
                  <YAxis tick={{fontSize:9,fill:'var(--text3)'}} axisLine={false} tickLine={false} tickFormatter={v=>v+'%'}/>
                  <Tooltip formatter={(v,n)=>[v+'%', n==='all'?'All voters VAN 1+2 %':'Dem primary voters VAN 1+2 %']}/>
                  <Bar dataKey="all" fill="#cdd8e8" radius={[2,2,0,0]} name="All voters">
                    {filtered.map((p,i)=><Cell key={i} fill={GEO_COLOR[p.geo]+'55'}/>)}
                  </Bar>
                  <Bar dataKey="dp" radius={[2,2,0,0]} name="Dem primary">
                    {filtered.map((p,i)=><Cell key={i} fill={GEO_COLOR[p.geo]}/>)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </>
      )}

      {/* ── TURNOUT TAB ── */}
      {tab==='turnout' && (
        <>
          <Card style={{overflow:'hidden',marginBottom:16}}>
            <div style={{overflowX:'auto'}}>
              <table className="data-table pm-table">
                <thead>
                  <tr>
                    <th onClick={()=>toggleSort('precinct')} style={{cursor:'pointer'}}>Precinct {sortArrow('precinct')}</th>
                    <th style={{textAlign:'right'}}>Registered</th>
                    <th style={{textAlign:'right'}}>Dem Primary Voters</th>
                    <th style={{textAlign:'right'}}>Turnout %</th>
                    <th style={{textAlign:'right'}}>Party Dem</th>
                    <th style={{textAlign:'right'}}>Party Rep</th>
                    <th style={{textAlign:'right'}}>Unenrolled</th>
                    <th style={{textAlign:'right'}}>Dem %</th>
                    <th style={{textAlign:'right'}}>Unenrolled %</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p,i)=>(
                    <tr key={p.precinct} className={i%2===0?'pm-row-even':''}>
                      <td style={{fontWeight:500}}>{p.precinct}</td>
                      <td className="mono" style={{textAlign:'right'}}>{p.total_voters.toLocaleString()}</td>
                      <td className="mono" style={{textAlign:'right'}}>{p.dem_primary_voters.toLocaleString()}</td>
                      <td style={{textAlign:'right'}}><Swatch pct={p.dem_primary_turnout_pct} hi="27ae60"/></td>
                      <td className="mono" style={{textAlign:'right'}}>{p.party_dem.toLocaleString()}</td>
                      <td className="mono" style={{textAlign:'right'}}>{p.party_rep.toLocaleString()}</td>
                      <td className="mono" style={{textAlign:'right'}}>{p.party_unenrolled.toLocaleString()}</td>
                      <td style={{textAlign:'right'}}><Swatch pct={p.dem_pct} hi="0d1b2a"/></td>
                      <td style={{textAlign:'right'}}><Swatch pct={p.unenrolled_pct} hi="717d7e"/></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          <Card>
            <div style={{padding:'16px 20px'}}>
              <div className="chart-title" style={{fontFamily:'var(--mono)',fontSize:11,letterSpacing:'.06em',textTransform:'uppercase',color:'var(--text3)',marginBottom:12}}>
                Dem primary turnout % by precinct
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={filtered.map(p=>({name:p.precinct.replace('Lawrence ','').replace('Methuen ','M'),pct:p.dem_primary_turnout_pct,geo:p.geo}))} margin={{top:0,right:10,bottom:0,left:-15}}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0ede8" vertical={false}/>
                  <XAxis dataKey="name" tick={{fontSize:9,fill:'var(--text3)'}} axisLine={false} tickLine={false}/>
                  <YAxis tick={{fontSize:9,fill:'var(--text3)'}} axisLine={false} tickLine={false} tickFormatter={v=>v+'%'}/>
                  <Tooltip formatter={v=>[v+'%','Turnout']}/>
                  <Bar dataKey="pct" radius={[2,2,0,0]} label={{position:'top',fontSize:9,fill:'var(--text3)',formatter:v=>v+'%'}}>
                    {filtered.map((p,i)=><Cell key={i} fill={GEO_COLOR[p.geo]}/>)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </>
      )}

      {/* ── DEMOGRAPHICS TAB ── */}
      {tab==='demo' && (
        <>
          <div className="pm-cards-grid">
            {filtered.map(p => (
              <div key={p.precinct} className="pm-card">
                <div className="pm-card-header" style={{borderLeftColor:GEO_COLOR[p.geo]}}>
                  <div>
                    <div className="pm-card-name">{p.precinct}</div>
                    <div style={{fontSize:11,color:'var(--text3)',fontFamily:'var(--mono)',marginTop:2}}>{p.total_voters.toLocaleString()} registered</div>
                  </div>
                  <span className="pm-geo-badge" style={{color:GEO_COLOR[p.geo],background:GEO_COLOR[p.geo]+'18'}}>{p.geo}</span>
                </div>
                <div style={{padding:'10px 14px'}}>
                  {/* Ethnicity - all 4 races, all 4 confidence bands */}
                  <div className="pm-demo-section-title">Likely ethnicity — all voters (all 4 confidence bands)</div>
                  {[
                    {label:'Hispanic', total:p.hisp_total, high:p.hisp_high, med:p.hisp_med, low:p.hisp_low, vlow:p.hisp_vlow, pct:p.hisp_pct, color:'#2980b9'},
                    {label:'White',    total:p.white_total, high:p.white_high, med:p.white_med, low:p.white_low, vlow:p.white_vlow, pct:p.white_pct, color:'#717d7e'},
                    {label:'Black',    total:p.black_total, high:p.black_high, med:p.black_med, low:p.black_low, vlow:p.black_vlow, pct:p.black_pct, color:'#c0392b'},
                    {label:'Asian',    total:p.asian_total, high:null, med:null, low:null, vlow:null, pct:p.asian_pct, color:'#27ae60'},
                  ].map(e=>(
                    <div key={e.label} style={{marginBottom:8}}>
                      <div className="pm-score-row">
                        <span className="pm-score-label" style={{fontWeight:500}}>{e.label}</span>
                        <div className="pm-score-track">
                          <div className="pm-score-fill" style={{width:`${e.pct}%`,background:e.color}}/>
                        </div>
                        <span className="pm-score-num" style={{fontWeight:500}}>{e.pct}% ({e.total.toLocaleString()})</span>
                      </div>
                      {e.high !== null && (
                        <div style={{display:'flex',gap:6,paddingLeft:8,marginTop:2}}>
                          {[['High',e.high],['Med',e.med],['Low',e.low],['V.Low',e.vlow]].map(([band,val])=>(
                            <span key={band} style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--text3)',background:'var(--surface2)',padding:'1px 5px',borderRadius:2}}>{band}: {val}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                  {/* Age */}
                  <div className="pm-demo-section-title" style={{marginTop:10}}>Age distribution</div>
                  {[
                    {label:'18–24', val:p.age_18_24},
                    {label:'25–34', val:p.age_25_34},
                    {label:'35–49', val:p.age_35_49},
                    {label:'50–64', val:p.age_50_64},
                    {label:'65+',   val:p.age_65p},
                  ].map(a=>(
                    <div key={a.label} className="pm-score-row">
                      <span className="pm-score-label">{a.label}</span>
                      <div className="pm-score-track">
                        <div className="pm-score-fill" style={{width:`${p.total_voters?a.val/p.total_voters*100:0}%`,background:'#0d1b2a'}}/>
                      </div>
                      <span className="pm-score-num">{a.val.toLocaleString()}</span>
                    </div>
                  ))}
                  {/* Sex */}
                  <div className="pm-card-footer-note">
                    Male: {p.male.toLocaleString()} · Female: {p.female.toLocaleString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
          {/* District-wide ethnicity chart */}
          <Card style={{marginTop:16}}>
            <div style={{padding:'16px 20px'}}>
              <div className="chart-title" style={{fontFamily:'var(--mono)',fontSize:11,letterSpacing:'.06em',textTransform:'uppercase',color:'var(--text3)',marginBottom:12}}>
                Ethnicity by precinct — Hispanic / White / Black / Asian (all 4 confidence bands)
              </div>
              <ResponsiveContainer width="100%" height={210}>
                <BarChart data={filtered.map(p=>({name:p.precinct.replace('Lawrence ','').replace('Methuen ','M'),hisp:p.hisp_pct,white:p.white_pct,black:p.black_pct,asian:p.asian_pct,geo:p.geo}))} margin={{top:0,right:10,bottom:0,left:-15}}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0ede8" vertical={false}/>
                  <XAxis dataKey="name" tick={{fontSize:9,fill:'var(--text3)'}} axisLine={false} tickLine={false}/>
                  <YAxis tick={{fontSize:9,fill:'var(--text3)'}} axisLine={false} tickLine={false} tickFormatter={v=>v+'%'}/>
                  <Tooltip formatter={(v,n)=>[v+'%',n==='hisp'?'Likely Hispanic':'Likely White']}/>
                  <Bar dataKey="hisp" fill="#2980b9" radius={[2,2,0,0]} name="Likely Hispanic"/>
                  <Bar dataKey="white" fill="#aab4be" radius={[2,2,0,0]} name="Likely White"/>
                  <Bar dataKey="black" fill="#c0392b" radius={[2,2,0,0]} name="Likely Black"/>
                  <Bar dataKey="asian" fill="#27ae60" radius={[2,2,0,0]} name="Likely Asian"/>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </>
      )}

      {/* ── IMPORT TAB ── */}
      {tab==='import' && (
        <div style={{maxWidth:600}}>
          <Alert type="info">
            Upload updated precinct data as CSV or TSV. Any columns present in the file will be imported. The app will replace the current dataset.
          </Alert>
          <Card style={{marginBottom:16}}>
            <div style={{padding:18}}>
              <FieldLabel>Upload CSV / TSV file</FieldLabel>
              <div className="pm-upload-zone" onClick={()=>fileRef.current?.click()}>
                <div className="pm-upload-icon">↑</div>
                <div className="pm-upload-text">Click to upload</div>
                <div className="pm-upload-sub">CSV or TSV — any column layout</div>
                <input ref={fileRef} type="file" accept=".csv,.tsv,.txt" onChange={handleFile} style={{display:'none'}}/>
              </div>
              <div style={{margin:'12px 0 6px',fontFamily:'var(--mono)',fontSize:11,color:'var(--text3)'}}>Or paste data:</div>
              <textarea className="ocpf-textarea" value={csvText} onChange={e=>setCsvText(e.target.value)} placeholder={"precinct\tgeo\ttotal_voters\t...\nLawrence Wa P02a\tLawrence\t336\t..."}/>
              {parseError && <div className="pm-parse-error">{parseError}</div>}
              <div style={{display:'flex',gap:8,marginTop:10}}>
                <Btn variant="navy" onClick={importCSV} disabled={!csvText.trim()}>Import</Btn>
                <Btn variant="secondary" onClick={resetToDefault}>Reset to uploaded file data</Btn>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
