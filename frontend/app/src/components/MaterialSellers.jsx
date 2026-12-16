import { useEffect, useMemo, useState } from 'react';
import { MapPin, Phone, Store, CalendarDays } from 'lucide-react';
import { api } from '../services/api';

// Approximate district centres, used for a first map pin until a village-level lookup completes.
const DISTRICT_CENTRES = {
  'amritsar': [31.634, 74.872], 'barnala': [30.378, 75.547], 'bathinda': [30.211, 74.945], 'faridkot': [30.673, 74.755],
  'fatehgarh sahib': [30.644, 76.395], 'fazilka': [30.403, 74.028], 'ferozepur': [30.925, 74.613], 'firozpur': [30.925, 74.613],
  'gurdaspur': [32.041, 75.405], 'hoshiarpur': [31.532, 75.917], 'jalandhar': [31.326, 75.576], 'kapurthala': [31.380, 75.381],
  'ludhiana': [30.901, 75.857], 'malerkotla': [30.531, 75.880], 'mansa': [29.988, 75.401], 'moga': [30.816, 75.171],
  'pathankot': [32.274, 75.652], 'patiala': [30.340, 76.387], 'rupnagar': [30.966, 76.533], 'ropar': [30.966, 76.533],
  's.a.s. nagar': [30.705, 76.717], 'mohali': [30.705, 76.717], 'sangrur': [30.245, 75.844],
  'shahid bhagat singh nagar': [31.125, 76.116], 'nawanshahr': [31.125, 76.116],
  'sri muktsar sahib': [30.474, 74.516], 'muktsar': [30.474, 74.516], 'tarn taran': [31.451, 74.928],
};

const money = v => `₹${Number(v).toLocaleString('en-IN')}`;
const safeJson = value => JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');

function buildMapDoc(points) {
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"><style>html,body,#map{height:100%;margin:0}</style></head><body><div id="map"></div><script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script><script>
const points=${safeJson(points)};
const centres=${safeJson(DISTRICT_CENTRES)};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const map=L.map('map').setView([30.9,75.8],7);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap contributors'}).addTo(map);
function popup(p,level){return '<b>'+esc(p.name)+'</b><br>'+esc(p.address)+'<br>'+(p.phone?'☎ '+esc(p.phone)+'<br>':'')+esc(p.materials)+'<br><small>'+level+'</small>';}
const markers=[];
function fit(){const b=markers.map(m=>m.getLatLng());if(b.length)map.fitBounds(b,{padding:[34,34],maxZoom:11});}
points.forEach((p,i)=>{
  let ll=null,level='';
  if(Number.isFinite(p.lat)&&Number.isFinite(p.lon)){ll=[p.lat,p.lon];level='Seller-provided location';}
  else{const c=centres[String(p.district||'').trim().toLowerCase()];if(c){ll=[c[0]+((i%5)-2)*0.012,c[1]+(Math.floor(i/5)%5-2)*0.012];level='Approximate district-level location';}}
  if(!ll)return;
  const m=L.marker(ll).addTo(map).bindPopup(popup(p,level));m.__p=p;m.__exact=level.startsWith('Seller');markers.push(m);
});
fit();
async function refine(){
  for(const m of markers){
    if(m.__exact)continue;const p=m.__p;
    try{
      const q=encodeURIComponent([p.village,p.district,'Punjab','India'].filter(Boolean).join(', '));
      const r=await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q='+q,{headers:{'Accept-Language':'en'}});
      const d=await r.json();
      if(d&&d[0]){const lat=Number(d[0].lat),lon=Number(d[0].lon);if(Number.isFinite(lat)&&Number.isFinite(lon)){m.setLatLng([lat,lon]);m.setPopupContent(popup(p,'Approximate village-level location'));fit();}}
    }catch(e){}
    await new Promise(r=>setTimeout(r,1100));
  }
}
refine();
</script></body></html>`;
}

/**
 * Lists sellers (with contact + address) who have open listings for a material and plots them on a map.
 * crop / plantPart / district are optional filters; with none set, every open listing is shown.
 */
export default function MaterialSellers({ crop = '', plantPart = '', district = '', heading = 'Sellers listing this material' }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setData(null); setError('');
    api.materialSellers({ crop, plant_part: plantPart, district })
      .then(res => active && setData(res))
      .catch(e => active && setError(e.message));
    return () => { active = false; };
  }, [crop, plantPart, district]);

  const sellers = useMemo(() => {
    const map = new Map();
    (data?.items || []).forEach(x => {
      if (!map.has(x.seller_id)) map.set(x.seller_id, { id: x.seller_id, name: x.seller_name, phone: x.seller_phone, address: x.address, village: x.village, district: x.district, lat: x.latitude, lon: x.longitude, listings: [] });
      map.get(x.seller_id).listings.push(x);
    });
    return [...map.values()];
  }, [data]);

  const points = useMemo(() => sellers.map(s => ({
    name: s.name, phone: s.phone, address: s.address, village: s.village, district: s.district,
    lat: s.lat == null ? null : Number(s.lat), lon: s.lon == null ? null : Number(s.lon),
    materials: [...new Set(s.listings.map(l => `${l.crop} ${l.plant_part}`))].join(', '),
  })), [sellers]);

  const label = [crop, plantPart].filter(Boolean).join(' — ') || 'all residues';

  return <section className="material-sellers">
    <div className="material-sellers-head">
      <div><span className="section-label">SELLERS &amp; MAP</span><h3><Store size={19}/>{heading}</h3><p>Open farmer listings for <strong>{label}</strong>{district ? ` in ${district}` : ''}. Contact details are entered by the sellers and are not verified.</p></div>
      <span className="material-sellers-count">{data ? `${sellers.length} seller${sellers.length === 1 ? '' : 's'}` : '…'}</span>
    </div>
    {error && <p className="comparison-error" role="alert">Seller listings unavailable: {error}</p>}
    {!error && !data && <p className="profile-note">Loading sellers…</p>}
    {data && !sellers.length && <div className="material-sellers-empty"><MapPin size={20}/><p>No seller has listed {label} yet. Listings published in the Marketplace by registered sellers will appear here automatically.</p></div>}
    {sellers.length > 0 && <>
      <iframe className="material-sellers-map" title={`Map of sellers listing ${label}`} loading="lazy" sandbox="allow-scripts allow-same-origin" srcDoc={buildMapDoc(points)}/>
      <p className="profile-note">Map pins are approximate (village or district level) unless the seller supplied exact coordinates.</p>
      <div className="seller-card-grid">
        {sellers.map(s => <article className="seller-card" key={s.id}>
          <h4>{s.name}</h4>
          <p className="seller-line"><MapPin size={14}/><span>{s.address}</span></p>
          <p className="seller-line"><Phone size={14}/><span>{s.phone ? <a href={`tel:${s.phone}`}>{s.phone}</a> : 'Not provided'}</span></p>
          <div className="seller-listings">
            {s.listings.map(l => <div className="seller-listing" key={l.listing_id}>
              <strong>{l.crop} — {l.plant_part}</strong>
              <span>{l.quantity_tonnes} tonnes · {money(l.price_per_tonne)}/tonne · {l.season}</span>
              {l.available_from && <small><CalendarDays size={12}/> Available from {l.available_from}</small>}
              {l.notes && l.notes.trim() && l.notes.trim().toUpperCase() !== 'N/A' && <small>{l.notes}</small>}
            </div>)}
          </div>
        </article>)}
      </div>
    </>}
  </section>;
}
