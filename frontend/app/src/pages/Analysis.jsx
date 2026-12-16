import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Leaf, Sprout, CheckCircle2, Info, FlaskConical, RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import MaterialPurposes from '../components/MaterialPurposes';
import MaterialSellers from '../components/MaterialSellers';
import { materialImage, DEFAULT_MATERIAL_IMAGE } from '../utils/materialImages';

export default function Analysis() {
  const location = useLocation();
  const navigate = useNavigate();
  const [catalogue, setCatalogue] = useState([]);
  const [crop, setCrop] = useState(location.state?.selectedCrop || '');
  const [part, setPart] = useState(location.state?.plantPart || '');
  const [profile, setProfile] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [predicting, setPredicting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.residues().then(data => {
      const items = data.items || [];
      setCatalogue(items);
      if (!crop && items.length) setCrop(items[0].Crop);
    }).catch(e => setError(e.message)).finally(() => setLoading(false));
  }, []);

  const crops = useMemo(() => [...new Set(catalogue.map(x => x.Crop))].sort(), [catalogue]);
  const parts = useMemo(() => catalogue.filter(x => x.Crop === crop).map(x => x['Plant part']).sort(), [catalogue, crop]);

  useEffect(() => {
    if (!crop || !parts.length) { setPart(''); setProfile(null); return; }
    if (!parts.includes(part)) setPart(parts[0]);
  }, [crop, parts]);

  useEffect(() => {
    if (!crop || !part) return;
    let active = true;
    setProfile(null); setResult(null); setError('');
    api.residueDetail(crop, part).then(data => active && setProfile(data)).catch(e => active && setError(e.message));
    return () => { active = false; };
  }, [crop, part]);

  const predict = async () => {
    setPredicting(true); setError(''); setResult(null);
    try { setResult(await api.predict({ crop, plant_part: part })); }
    catch (e) { setError(e.message); }
    finally { setPredicting(false); }
  };

  const values = result?.composition || profile?.median_values || profile?.mean_values;
  return <main className="analysis-page">
    <section className="analysis-header"><div className="container">
      <button className="analysis-back" onClick={() => navigate('/explore')}><ArrowRight size={15} style={{transform:'rotate(180deg)'}}/> Back to Explore</button>
      <div className="analysis-heading"><div><span className="section-label">MATERIAL SUITABILITY CHECKER</span><h1>Check your<br/><span>residue potential.</span></h1><p>Select a crop and its residue type. AgriFiber AI derives typical composition values and sends the exact five trained features to the saved Decision Tree model.</p></div><div className="analysis-heading-icon"><FlaskConical size={46} strokeWidth={1.2}/><span>DATASET-BASED ML PREDICTION</span></div></div>
    </div></section>
    <section className="analysis-main"><div className="container"><div className="analysis-layout">
      <div className="analysis-form-card"><div className="form-card-heading"><div><span className="section-label">STEP 01 / CHOOSE MATERIAL</span><h2>Select your plant</h2><p>Crop and residue-type options come from the trained model's dataset. The season field is crop-level metadata and does not alter the five Decision Tree inputs.</p></div><div className="form-heading-icon"><Leaf size={23}/></div></div>
        {loading ? <p>Loading dataset categories…</p> : <>
          <div className="property-input-grid" style={{gridTemplateColumns:'1fr 1fr'}}>
            <div className="property-field"><label htmlFor="crop-select"><span className="property-field-icon"><Sprout size={17}/></span><span><strong>Plant / Crop</strong><small>Dataset category</small></span></label><select id="crop-select" value={crop} onChange={e=>setCrop(e.target.value)}>{crops.map(x=><option key={x} value={x}>{x}</option>)}</select></div>
            <div className="property-field"><label htmlFor="part-select"><span className="property-field-icon"><Leaf size={17}/></span><span><strong>Plant part</strong><small>Filtered by selected crop</small></span></label><select id="part-select" value={part} onChange={e=>setPart(e.target.value)}>{parts.map(x=>{const row=catalogue.find(item=>item.Crop===crop&&item['Plant part']===x);return <option key={x} value={x}>{x}</option>})}</select></div>
          </div>
          <div className="selected-material"><div className="selected-material-icon has-image">{part ? <img src={materialImage(crop,part)} alt={`${crop} ${part}`} onError={e=>{e.currentTarget.onerror=null;e.currentTarget.src=DEFAULT_MATERIAL_IMAGE}}/> : <Leaf size={22}/>}</div><div><small>SELECTED MATERIAL</small><strong>{crop} — {part}</strong></div></div>
          {crop && part && <MaterialPurposes crop={crop} plantPart={part}/>}
          <div className="comparison-info"><Info size={17}/><p>Composition is automatically estimated from the selected crop and residue-type records. If exact records are missing, the system uses a crop-level or overall training-dataset median so the trained Decision Tree can still return a prediction.</p></div>
          <div className="form-information"><Info size={17}/><p>Estimated median composition: cellulose {values?.['Cellulose (%)'] != null ? `${Number(values['Cellulose (%)']).toFixed(2)}%` : '—'}, lignin {values?.['Lignin (%)'] != null ? `${Number(values['Lignin (%)']).toFixed(2)}%` : '—'}, ash {values?.['Ash (%)'] != null ? `${Number(values['Ash (%)']).toFixed(2)}%` : '—'}. These are dataset averages, not laboratory measurements.</p></div>
          {profile && <p className="profile-note">Based on {profile.records} complete exact-match record(s). {profile.fallback_used ? `Fallback used: ${profile.composition_method}.` : 'Exact crop–part median used.'}</p>}
          {error && <div className="comparison-error" role="alert">{error}</div>}
          <div className="form-actions"><button type="button" className="reset-button" onClick={()=>{setResult(null);setError('')}}><RefreshCw size={16}/> Reset</button><button type="button" className="submit-analysis-btn" onClick={predict} disabled={!crop || !part || predicting}>{predicting?'Predicting…':'Check Suitability'} <ArrowRight size={17}/></button></div>
        </>}
      </div>
      <aside className="analysis-sidebar"><div className="analysis-side-card material-side-card"><div className="side-card-top"><span className="section-label">HOW IT WORKS</span><span className="side-leaf"><Sprout size={21}/></span></div><h3>Automatic composition estimation</h3><p>The backend retrieves median cellulose, lignin and ash values from the selected dataset group and passes them with crop and plant-part labels to the trained Decision Tree model.</p><div className="profile-divider"/><p><strong>Model output:</strong> Not Suitable, Moderately Suitable, Suitable or Highly Suitable.</p><p><strong>Current dataset:</strong> {catalogue.length} crop–plant-part combinations are available through the API.</p></div></aside>
    </div>
    {crop && part && <MaterialSellers crop={crop} plantPart={part}/>}
    {result && <section className="comparison-results"><div className="results-heading"><div><span className="section-label">STEP 02 / PREDICTION RESULT</span><h2>Fibre suitability</h2><p>{result.crop} — {result.plant_part}</p></div><div className="results-icon"><CheckCircle2 size={24}/></div></div><div className="comparison-chart-card"><span className="section-label">PROVISIONAL Decision Tree PREDICTION</span><h2>{result.predicted_class}</h2><p>{result.interpretation}</p>{result.fallback_used && <div className="comparison-result-note"><Info size={16}/><span>Exact crop–part chemistry was unavailable. A broader dataset median was supplied to the trained model; interpret the prediction cautiously.</span></div>}<div className="property-list" style={{marginTop:20}}><span>Cellulose: {Number(result.composition.cellulose).toFixed(2)}%</span><span>Lignin: {Number(result.composition.lignin).toFixed(2)}%</span><span>Ash: {Number(result.composition.ash).toFixed(2)}%</span><span>Exact-match records: {result.records_used}</span><span>Model: {result.model} (trained Decision Tree)</span><span>Composition method: {result.composition_method}</span></div><div className="comparison-result-note"><Info size={16}/><span>This is a dataset-based estimate. It does not establish laboratory-validated fibre quality or suitability for a specific finished product.</span></div><button className="profile-analyse-btn" onClick={()=>navigate('/recommendations')}>Find materials for a product purpose <ArrowRight size={17}/></button></div></section>}
    </div></section>
  </main>;
}
