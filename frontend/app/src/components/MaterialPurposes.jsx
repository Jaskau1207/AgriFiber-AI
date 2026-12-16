import { useEffect, useState } from 'react';
import { Factory, Info } from 'lucide-react';
import { api } from '../services/api';

export default function MaterialPurposes({ crop, plantPart }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!crop || !plantPart) { setData(null); return; }
    let active = true;
    setData(null); setError('');
    api.residuePurposes(crop, plantPart)
      .then(res => active && setData(res))
      .catch(e => active && setError(e.message));
    return () => { active = false; };
  }, [crop, plantPart]);

  return <div className="material-purposes">
    <h3><Factory size={18}/>Purpose of this material</h3>
    {error && <p className="profile-note">Purpose labels unavailable: {error}</p>}
    {!error && !data && <p className="profile-note">Loading purpose labels…</p>}
    {data && (data.purposes.length ? <div className="purpose-chip-list">
      {data.purposes.map(p => <div className="purpose-chip" key={p.purpose}>
        <strong>{p.purpose}</strong>
        <span>{p.use}</span>
        <small>{p.method} · {p.records} record{p.records === 1 ? '' : 's'}</small>
      </div>)}
    </div> : <p className="profile-note">No manufacturing purpose (textiles, paper, packaging, ropes / sacks) is assigned to this material in the dataset.</p>)}
    {data && <p className="purpose-chip-note"><Info size={13}/>{data.note}</p>}
  </div>;
}
