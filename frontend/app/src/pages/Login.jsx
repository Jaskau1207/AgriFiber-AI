import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import { Sprout, UserRound, Tractor, ArrowRight } from 'lucide-react';

const field={width:'100%',padding:'13px 14px',border:'1px solid #d7ddd7',borderRadius:7,marginTop:7,fontSize:15,background:'#f7f8f7'};
export default function Login(){
 const [params]=useSearchParams(); const navigate=useNavigate();
 const [role,setRole]=useState(params.get('role')==='seller'?'seller':'buyer');
 const [mode,setMode]=useState('login'); const [phone,setPhone]=useState('');
 const [form,setForm]=useState({name:'',phone:'',district:'',village:''}); const [busy,setBusy]=useState(false); const [error,setError]=useState('');
 const submit=async e=>{e.preventDefault();setBusy(true);setError('');try{const user=mode==='login'?await api.login({role,phone}):await api.register({...form,role});localStorage.setItem('agrifiber_user',JSON.stringify(user));navigate('/marketplace')}catch(err){setError(err.message)}finally{setBusy(false)}};
 return <main style={{minHeight:'calc(100vh - 82px)',background:'#f3f4f0'}}>
  <div style={{background:'#fff',padding:'20px max(5.5vw,24px)',borderBottom:'1px solid #e4e7e2'}}><div style={{fontSize:17,color:'#46534b',marginBottom:16}}>Welcome to AgriFiber AI · Access the residue sourcing platform</div><div style={{display:'flex',gap:34,flexWrap:'wrap'}}><button onClick={()=>{setRole('buyer');setMode('login')}} style={{border:0,background:'none',fontSize:17,color:'#164b39',display:'flex',alignItems:'center',gap:10,cursor:'pointer'}}><UserRound/> Buyer access</button><button onClick={()=>{setRole('seller');setMode('login')}} style={{border:0,background:'none',fontSize:17,color:'#164b39',display:'flex',alignItems:'center',gap:10,cursor:'pointer'}}><Tractor/> Farmer / Seller access</button></div></div>
  <div style={{maxWidth:1240,margin:'0 auto',padding:'48px 24px',display:'grid',gridTemplateColumns:'minmax(0,1.35fr) minmax(320px,.75fr)',gap:36,alignItems:'center'}}>
   <section style={{minHeight:510,borderRadius:14,padding:'56px 48px',color:'#fff',background:'linear-gradient(110deg,rgba(14,28,22,.92),rgba(22,40,32,.78)),url(https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1400&q=80) center/cover',display:'flex',flexDirection:'column',justifyContent:'center'}}><span style={{letterSpacing:2,fontSize:12,fontWeight:700,color:'#c5dfc9'}}>AgriFiber AI PORTAL</span><h1 style={{fontSize:'clamp(32px,4vw,48px)',lineHeight:1.12,margin:'16px 0'}}>Connect agricultural residues with the right industries.</h1><p style={{fontSize:17,lineHeight:1.7,maxWidth:580,color:'#e7eee8'}}>Discover crop-residue availability, compare farmer-listed quantities and prices, and locate collection points across Punjab.</p><div style={{display:'flex',gap:12,marginTop:25,alignItems:'center'}}><Sprout size={25}/><span>From farm residue to useful fibre resources</span></div></section>
   <section style={{background:'#fff',borderRadius:12,boxShadow:'0 12px 38px rgba(20,40,25,.12)',overflow:'hidden'}}><div style={{background:'#3f4742',color:'#fff',padding:'28px 30px',textAlign:'center'}}><h2 style={{fontSize:25,fontWeight:500,margin:0}}>{mode==='login'?'Login to AgriFiber AI':`Register as ${role==='buyer'?'Buyer':'Farmer / Seller'}`}</h2><p style={{margin:'9px 0 0',color:'#e2e8e3'}}> {role==='buyer'?'Buyer account access':'Farmer and residue supplier access'}</p></div>
    <form onSubmit={submit} style={{padding:'30px 32px'}}><label style={{display:'block',fontSize:14,fontWeight:600,color:'#414b44'}}>Login as<select value={role} onChange={e=>setRole(e.target.value)} style={field}><option value="buyer">Buyer</option><option value="seller">Farmer / Seller</option></select></label>
     {mode==='login'?<label style={{display:'block',fontSize:14,fontWeight:600,color:'#414b44',marginTop:20}}>Registered phone number<input required value={phone} onChange={e=>setPhone(e.target.value)} style={field} placeholder="Enter your registered phone number"/></label>:<div style={{marginTop:16,display:'grid',gap:12}}>{[['name','Full name'],['phone','Phone number'],['district','District'],['village','Village / town']].map(([k,label])=><label key={k} style={{fontSize:14,fontWeight:600,color:'#414b44'}}>{label}<input required value={form[k]} onChange={e=>setForm(old=>({...old,[k]:e.target.value}))} style={field} placeholder={label}/></label>)}</div>}
     {error&&<p style={{color:'#a32b25',fontSize:13,marginTop:14}}>{error}</p>}
     <button disabled={busy} style={{width:'100%',marginTop:22,padding:14,border:0,borderRadius:7,background:'#174b38',color:'#fff',fontSize:16,fontWeight:700,cursor:'pointer'}}>{busy?'Please wait…':mode==='login'?'Login':'Create account'} <ArrowRight size={16} style={{verticalAlign:'middle'}}/></button>
     <p style={{marginTop:20,color:'#4b554e',fontSize:14}}>{mode==='login'?<>Not a user? <button type="button" onClick={()=>setMode('register')} style={{border:0,background:'none',color:'#14533b',fontWeight:700,cursor:'pointer'}}>Register</button></>:<>Already registered? <button type="button" onClick={()=>setMode('login')} style={{border:0,background:'none',color:'#14533b',fontWeight:700,cursor:'pointer'}}>Login</button></>}</p>
     <p style={{fontSize:12,color:'#7b837d',lineHeight:1.5}}>No CAPTCHA is used. This prototype currently uses phone-number and role matching; it does not yet provide OTP or password-based identity verification.</p>
    </form>
   </section>
  </div>
 </main>
}
