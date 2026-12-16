import { useState } from 'react';
import { ArrowRight, Leaf, PackageSearch, Info, MapPin, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import { useNavigate } from 'react-router-dom';

const purposes = [
  ['Textiles', 'Cellulose-rich records meeting the strict textile composition rule'],
  ['Paper', 'Cellulose-rich records with lower lignin'],
  ['Packaging', 'Cellulose-rich records with lower lignin'],
  ['Ropes / Sacks', 'Strict matches first, followed by relative-composition fallback records'],
];

export default function Recommendations() {
  const navigate = useNavigate();
  const [purpose, setPurpose] = useState(purposes[0][0]);
  const [data, setData] = useState(null);
  const [season, setSeason] = useState('Any season');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const search = async () => {
    setLoading(true); setError(''); setData(null);
    try { setData(await api.purposeRecommendations(purpose, 5, season)); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };
  return <main className="purpose-page">
    <section className="analysis-header"><div className="container"><div className="analysis-heading"><div><span className="section-label">PURPOSE-BASED MATERIAL DISCOVERY</span><h1>Find the right<br/><span>residue for your idea.</span></h1><p>Choose one of the four dataset-defined purposes and a season. Recommendations are filtered using the updated purpose labels, then ranked by dataset fibre suitability and whether the purpose assignment came from a strict rule or relative-composition fallback.</p></div><div className="analysis-heading-icon"><PackageSearch size={46} strokeWidth={1.2}/><span>TOP FIVE MATERIALS</span></div></div></div></section>
    <section className="purpose-content container">
      <div className="analysis-form-card purpose-form"><div className="form-card-heading"><div><span className="section-label">STEP 01 / YOUR APPLICATION</span><h2>What do you want to make?</h2><p>Only purposes represented in the updated dataset are available here.</p></div><div className="form-heading-icon"><Sparkles size={23}/></div></div>
        <label style={{display:'block',margin:'18px 0 8px',fontWeight:600}}>Filter availability by season</label><select value={season} onChange={e=>{setSeason(e.target.value);setData(null)}} style={{padding:'12px 14px',borderRadius:10,minWidth:220}}>{['Any season','Kharif','Rabi','All Year Round'].map(x=><option key={x}>{x}</option>)}</select><div className="purpose-options">{purposes.map(([name,desc])=><button key={name} className={`purpose-option ${purpose===name?'active':''}`} onClick={()=>{setPurpose(name);setData(null)}}><strong>{name}</strong><small>{desc}</small></button>)}</div>
        <button className="submit-analysis-btn" onClick={search} disabled={loading}>{loading?'Finding materials…':'Recommend Top 5 Materials'} <ArrowRight size={17}/></button>
      </div>
      {error && <div className="comparison-error" role="alert">{error}</div>}
      {data && <section className="purpose-results"><div className="results-heading"><div><span className="section-label">STEP 02 / YOUR SHORTLIST</span><h2>Recommended materials</h2><p>Ranked for: {data.purpose} · showing {data.count} purpose-ranked crop candidates · one best-scoring part per crop</p></div><div className="results-icon"><Leaf size={23}/></div></div>
        {data.recommendations.map((r,i)=><article className="purpose-result-card" key={`${r.crop}-${r.plant_part}`}><div className="purpose-rank">{String(i+1).padStart(2,'0')}</div><div className="purpose-result-main"><span className="section-label">Decision Tree: {r.predicted_class.toUpperCase()} · {r.purpose_classification_method.toUpperCase()}</span><h3>{r.crop} — {r.plant_part}</h3><p>{r.reason}</p><p><strong>Purpose assignment:</strong> {r.purpose_classification_method}. <strong>Dataset suitability:</strong> {r.dataset_suitability}.</p><p><strong>Residue generation season:</strong> {r.availability?.crop_generation_season || 'Season to verify'}. <strong>Seller-listed supply:</strong> {r.availability?.listing_count ? `${r.availability.listed_tonnes} tonnes across ${r.availability.listing_count} listing(s) matching ${season}.` : `No farmer listings currently match ${season}; commercial supply is unverified.`}</p><div className="purpose-composition"><span>Cellulose <b>{Number(r.composition.cellulose).toFixed(1)}%</b></span><span>Lignin <b>{Number(r.composition.lignin).toFixed(1)}%</b></span><span>Ash <b>{Number(r.composition.ash).toFixed(1)}%</b></span><span>Dataset records <b>{r.records_used}</b></span><span>Listed quantity <b>{r.availability?.listed_tonnes ?? 0} tonnes</b></span><span>Season listings <b>{r.availability?.listing_count ?? 0}</b></span>{r.dataset_indicators?.pulp_yield_potential != null && <span>Pulp potential <b>{Number(r.dataset_indicators.pulp_yield_potential).toFixed(1)}</b></span>}{r.dataset_indicators?.tensile_strength_potential != null && <span>Tensile potential <b>{Number(r.dataset_indicators.tensile_strength_potential).toFixed(1)}</b></span>}</div></div><button className="purpose-find-source" onClick={()=>navigate('/sources',{state:{crop:r.crop,plantPart:r.plant_part}})}>Find sources <ArrowRight size={14}/></button></article>)}
        <div className="comparison-result-note"><Info size={17}/><span>{data.limitation}</span></div>
      </section>}
      <div className="purpose-disclaimer"><Info size={17}/><p><strong>How to interpret these recommendations:</strong> the ranking uses the dataset Fiber_Suitability class first, then gives Strict Rule assignments priority over Relative Composition assignments when suitability classes are equal, followed by the dataset Fiber_Suitability_Score. The Decision Tree prediction is shown separately. Textile suitability, for example, also depends on fibre length, fineness, flexibility and processing behaviour, which are not available in the current dataset.</p></div>
      <div className="purpose-source-cta"><div><span className="section-label">NEXT STEP</span><h2>Need to source a material?</h2><p>Check the Punjab source register. Commercial suppliers and quantities will appear only when verified source records are available.</p></div><button onClick={()=>navigate('/sources')}>Explore source finder <MapPin size={16}/></button></div>
    </section>
  </main>;
}
