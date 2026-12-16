import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, Leaf, FlaskConical, Sprout, Recycle, Wheat, CheckCircle2, Info } from 'lucide-react';
import { api } from '../services/api';
import MaterialPurposes from '../components/MaterialPurposes';
import MaterialSellers from '../components/MaterialSellers';
import { materialImage, DEFAULT_MATERIAL_IMAGE } from '../utils/materialImages';

const iconFor = (part = '') => /husk|cob/i.test(part) ? Recycle : /straw|stover|stalk|haulm/i.test(part) ? Wheat : Sprout;
const labelFor = (item) => `${item.Crop} — ${item['Plant part']}`;

export default function Explore() {
  const navigate = useNavigate();
  const location = useLocation();
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(location.state?.selectedMaterial || null);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.residues().then(data => {
      if (!active) return;
      const rows = data.items || [];
      setItems(rows);
      if (location.state?.selectedCrop) {
        const match = rows.find(x => x.Crop.toLowerCase() === location.state.selectedCrop.toLowerCase() && (!location.state.plantPart || x['Plant part'].toLowerCase() === location.state.plantPart.toLowerCase())) || rows.find(x => `${x.Crop} ${x['Plant part']}`.toLowerCase() === location.state.selectedCrop.toLowerCase());
        if (match) setSelected(labelFor(match));
      } else if (location.state?.selectedMaterial) {
        const match = rows.find(x => labelFor(x) === location.state.selectedMaterial);
        if (match) setSelected(labelFor(match));
      }
    }).catch(e => active && setError(e.message)).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const activeItem = useMemo(() => items.find(x => labelFor(x) === selected), [items, selected]);
  useEffect(() => {
    if (!activeItem) { setDetail(null); return; }
    let active = true;
    api.residueDetail(activeItem.Crop, activeItem['Plant part'])
      .then(data => active && setDetail(data))
      .catch(e => active && setError(e.message));
    return () => { active = false; };
  }, [activeItem]);

  const goAnalysis = () => navigate('/analysis', { state: { selectedCrop: activeItem.Crop, plantPart: activeItem['Plant part'] } });

  return <main className="explore-page">
    <section className="explore-hero"><div className="container">
      <button className="back-home" onClick={() => navigate('/')}><ArrowLeft size={15}/> Back to Home</button>
      <div className="explore-hero-content"><span className="section-label">PUNJAB PILOT · MATERIAL COLLECTION</span>
        <h1>Explore the<br/><span>world of residues.</span></h1>
        <p>Explore crop and plant-part records from the project's cleaned composition dataset. Select a material to view its available properties and suitability-label distribution.</p>
        <div className="explore-count"><span>{String(items.length).padStart(2,'0')}</span><div><strong>Dataset combinations</strong><small>Records available through the ML dataset API</small></div></div>
      </div>
    </div></section>
    <section className="residue-collection"><div className="container">
      <div className="collection-heading"><div><span className="section-label">SELECT A MATERIAL</span><h2>Residue dataset catalogue</h2></div><p>These are dataset categories, not yet a fully verified commercial sourcing directory.</p></div>
      {loading && <p>Loading material catalogue…</p>}{error && <p role="alert">API connection: {error}. Start the backend and refresh.</p>}
      {!loading && <div className="residue-selection-grid">{items.map((item,index) => { const name=labelFor(item); const Icon=iconFor(item['Plant part']); return <button className={`residue-selection-card ${selected===name?'selected':''}`} key={`${item.Crop}-${item['Plant part']}`} onClick={()=>{setSelected(name);setError('')}}><div className="residue-selection-image"><img src={materialImage(item.Crop,item['Plant part'])} alt={name} loading="lazy" onError={e=>{e.currentTarget.onerror=null;e.currentTarget.src=DEFAULT_MATERIAL_IMAGE}}/><span className="residue-index">{String(index+1).padStart(2,'0')}</span>{selected===name&&<span className="residue-selected-mark"><CheckCircle2 size={18}/></span>}</div><div className="residue-selection-content"><span>DATASET MATERIAL</span><h3>{name}</h3><div className="residue-card-bottom"><span><Icon size={15}/>{item.Crop}</span><ArrowUpRight size={18}/></div></div></button>})}</div>}
    </div></section>
    <section className="material-profile-section"><div className="container">{!activeItem ? <div className="profile-empty"><div className="empty-icon"><Leaf size={30}/></div><span className="section-label">MATERIAL PROFILE</span><h2>Choose a material to begin.</h2><p>Select a crop and plant part above to view the composition values available in the dataset.</p></div> : <><div className="material-profile"><div className="profile-image"><img src={materialImage(activeItem.Crop,activeItem['Plant part'])} alt={`${activeItem.Crop} ${activeItem['Plant part']}`} onError={e=>{e.currentTarget.onerror=null;e.currentTarget.src=DEFAULT_MATERIAL_IMAGE}}/><span className="profile-image-label">DATASET PROFILE / {activeItem.Crop.toUpperCase()}</span></div><div className="profile-content"><span className="section-label">CROP RESIDUE DATA</span><h2>{activeItem.Crop} {activeItem['Plant part']}</h2><p className="profile-description">Median composition values for this crop and plant-part combination. Values are aggregated from available records; the number of source records is shown below.</p><div className="profile-origin"><Sprout size={17}/><span><small>DATASET RECORDS</small><strong>{detail?.records ?? 'Loading…'}</strong></span></div><div className="profile-divider"/><h3><Info size={18}/>Available material properties</h3><div className="property-list">{['Cellulose (%)','Lignin (%)','Ash (%)'].map(k=><span key={k}><CheckCircle2 size={14}/>{k}: {detail?.mean_values?.[k] == null ? 'Not available' : `${Number(detail.mean_values[k]).toFixed(2)}%`}</span>)}</div><MaterialPurposes crop={activeItem.Crop} plantPart={activeItem['Plant part']}/><h3 className="application-heading"><FlaskConical size={18}/>ML suitability assessment</h3><p className="profile-description">Run the suitability checker to send this dataset-derived composition profile to the trained Decision Tree model. The model prediction is provisional and does not replace laboratory testing.</p><p className="profile-note">{detail?.note || 'Values are dataset aggregates. Their experimental or formula-derived basis must be verified.'}</p><button className="profile-analyse-btn" onClick={goAnalysis}>Analyse This Material <ArrowRight size={18}/></button></div></div><MaterialSellers crop={activeItem.Crop} plantPart={activeItem['Plant part']}/></>}</div></section>
    <section className="explore-bottom-banner"><div className="container"><div><span>BEYOND AGRICULTURAL WASTE</span><h2>Every material deserves a second look.</h2></div><div className="bottom-leaf"><Leaf size={43}/></div></div></section>
  </main>;
}
