import { useEffect, useState } from 'react';
import { MapPin, Smartphone, Clock3, BatteryFull, Bell, ShieldCheck, LogOut, Copy, Users } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './lib/supabase';

const items = [
 { label: 'Lokasi dibagikan', value: 'Belum tersedia', icon: MapPin, note: 'Menunggu perangkat terhubung' },
 { label: 'Penggunaan aplikasi', value: '—', icon: Smartphone, note: 'Statistik dengan izin perangkat' },
 { label: 'Waktu layar', value: '—', icon: Clock3, note: 'Ringkasan harian' },
 { label: 'Baterai perangkat', value: '—', icon: BatteryFull, note: 'Status terakhir yang dibagikan' },
];

export default function App() {
 const [session,setSession] = useState<Session|null>(null);
 const [loading,setLoading] = useState(true);
 const [busy,setBusy] = useState(false);
 const [message,setMessage] = useState('');
 const [email,setEmail] = useState('');
 const [password,setPassword] = useState('');
 const [familyName,setFamilyName] = useState('');
 const [familyId,setFamilyId] = useState('');
 const [invite,setInvite] = useState('');
 const [inviteExpiry,setInviteExpiry] = useState('');
 const [mode,setMode] = useState<'login'|'signup'>('login');

 useEffect(() => {
   if (!supabase) { setLoading(false); return; }
   supabase.auth.getSession().then(({data})=>{setSession(data.session);setLoading(false);});
   const {data:{subscription}} = supabase.auth.onAuthStateChange((_event,next)=>setSession(next));
   return ()=>subscription.unsubscribe();
 },[]);

 useEffect(() => {
   if (!supabase || !session) return;
   let active = true;
   supabase.from('families').select('id,name').order('created_at',{ascending:true}).limit(1).maybeSingle()
     .then(({data,error}) => {
       if (!active) return;
       if (data) { setFamilyId(data.id); setFamilyName(data.name); }
       if (error) setMessage(error.message);
     });
   return () => { active = false; };
 }, [session?.user.id]);

 async function authenticate(e:import('react').FormEvent) {
   e.preventDefault(); if(!supabase) return;
   setBusy(true);setMessage('');
   const result = mode==='signup'
     ? await supabase.auth.signUp({email,password})
     : await supabase.auth.signInWithPassword({email,password});
   setBusy(false);
   if(result.error) setMessage(result.error.message);
   else if(mode==='signup' && !result.data.session) setMessage('Periksa email untuk konfirmasi akun, lalu masuk.');
   else setMessage('Berhasil masuk.');
 }
 async function createFamily(e:import('react').FormEvent) {
   e.preventDefault(); if(!supabase) return;
   setBusy(true);setMessage('');
   const {data,error}=await supabase.rpc('create_family',{p_name:familyName});
   setBusy(false);
   if(error) setMessage(error.message); else {setFamilyId(data);setMessage('Keluarga berhasil dibuat. Buat kode pairing untuk perangkat anak.');}
 }
 async function makeInvite() {
   if(!supabase || !familyId) return;
   setBusy(true);setMessage('');
   const {data,error}=await supabase.rpc('create_pairing_invite',{p_family_id:familyId});
   setBusy(false);
   if(error) setMessage(error.message); else {setInvite(data?.[0]?.pairing_code??'');setInviteExpiry(data?.[0]?.expires_at??'');}
 }
 async function signOut(){await supabase?.auth.signOut();setFamilyId('');setInvite('');}
 if(loading) return <main className="auth-wrap"><p>Memuat sesi…</p></main>;
 if(!supabase) return <main className="auth-wrap"><section className="auth-card"><ShieldCheck/><h1>FAMILY GUARD</h1><p>Atur VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di environment dashboard.</p></section></main>;
 if(!session) return <main className="auth-wrap"><form className="auth-card" onSubmit={authenticate}><ShieldCheck size={34}/><h1>FAMILY GUARD</h1><p>Masuk atau buat akun orang tua.</p><div className="auth-tabs"><button type="button" className={mode==='login'?'selected':''} onClick={()=>setMode('login')}>Masuk</button><button type="button" className={mode==='signup'?'selected':''} onClick={()=>setMode('signup')}>Daftar</button></div><label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email"/></label><label>Password<input type="password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==='signup'?'new-password':'current-password'}/></label><button className="primary" disabled={busy}>{busy?'Memproses…':mode==='login'?'Masuk':'Buat akun'}</button>{message&&<p className="message">{message}</p>}<small>Password minimal 8 karakter. Jangan gunakan password yang sama dengan akun lain.</small></form></main>;
 return <main className="shell"><aside className="sidebar"><div className="brand"><ShieldCheck/> FAMILY GUARD</div><nav><a className="active">Ringkasan</a><a>Perangkat keluarga</a><a>Aktivitas</a><a>Pengaturan & privasi</a></nav><small className="side-foot">Family Safety Platform</small></aside><section className="content"><header><div><small>PARENT CONTROL CENTER</small><h1>Ringkasan keluarga</h1></div><button className="signout" onClick={signOut}><LogOut size={16}/> Keluar</button></header><div className="welcome"><div><span className="eyebrow">SELAMAT DATANG</span><h2>Keamanan keluarga, lebih terarah.</h2><p>Pantau informasi yang dibagikan secara transparan oleh perangkat keluarga.</p></div><ShieldCheck size={48}/></div><div className="notice"><Bell size={18}/>Akun aktif: {session.user.email}. Data perangkat belum dikumpulkan.</div>
 <section className="family-setup"><div className="family-title"><Users/><div><h3>Siapkan keluarga</h3><p>Buat keluarga lalu hasilkan kode sekali pakai untuk menghubungkan akun anak.</p></div></div>{!familyId?<form className="inline-form" onSubmit={createFamily}><input required minLength={2} maxLength={60} placeholder="Nama keluarga" value={familyName} onChange={e=>setFamilyName(e.target.value)}/><button className="primary" disabled={busy}>{busy?'Memproses…':'Buat keluarga'}</button></form>:<div className="invite-area"><p>ID keluarga: <code>{familyId}</code></p><button className="primary" onClick={makeInvite} disabled={busy}>{busy?'Membuat…':'Buat kode pairing'}</button>{invite&&<div className="invite-code"><span>Kode sekali pakai (berlaku 30 menit)</span><strong>{invite}</strong><button onClick={()=>navigator.clipboard.writeText(invite)}><Copy size={15}/> Salin</button><small>Kedaluwarsa: {new Date(inviteExpiry).toLocaleString()}</small></div>}</div>}{message&&<p className="message">{message}</p>}</section>
 <div className="section-head"><div><h3>Status perangkat</h3><p>Informasi dari perangkat keluarga yang dipasangkan.</p></div></div><div className="cards">{items.map(({label,value,icon:Icon,note})=><article className="card" key={label}><div className="card-top"><span>{label}</span><Icon size={19}/></div><strong>{value}</strong><small>{note}</small></article>)}</div><section className="empty"><Smartphone size={30}/><h3>Belum ada perangkat terhubung</h3><p>Pairing akun anak sudah disiapkan pada tahap awal. Pengiriman lokasi dan statistik tetap nonaktif sampai izin dan kontrol berbagi di perangkat diterapkan.</p></section><footer>FAMILY GUARD · Berbagi data harus terlihat, disetujui, dan dapat dihentikan di perangkat anak.</footer></section></main>;
}
