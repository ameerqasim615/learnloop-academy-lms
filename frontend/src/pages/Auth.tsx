import { useState } from 'react';
import { Link,useNavigate,useLocation } from 'react-router-dom';
import { GraduationCap,BookOpen,Presentation } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Role } from '../lib/api';
const dest=(role:Role)=>role==='admin'?'/admin':role==='instructor'?'/instructor':'/dashboard';
export function Login(){
  const {login,toast}=useApp();const nav=useNavigate();const loc=useLocation();
  const [email,setEmail]=useState('');const [password,setPassword]=useState('');const [busy,setBusy]=useState(false);const [err,setErr]=useState('');
  const submit=async(e:React.FormEvent)=>{e.preventDefault();setErr('');
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){setErr('Enter a valid email address.');return}
    if(!password){setErr('Enter your password.');return}
    setBusy(true);try{const u=await login(email.trim(),password);toast(`Welcome back, ${u.name}!`);nav((loc.state as any)?.from||dest(u.role))}
    catch(e:any){setErr(e.message)}finally{setBusy(false)}};
  return <div className="mx-auto max-w-md px-4 py-14">
    <div className="card p-7"><span className="mx-auto flex h-14 w-14 items-center justify-center rounded-3xl bg-violet-deep text-amber-pop"><GraduationCap className="h-8 w-8"/></span>
    <h1 className="font-display mt-4 text-center text-2xl font-extrabold">Welcome back</h1>
    <p className="mt-1 text-center text-sm text-ink/55">Log in to continue your learning journey.</p>
    <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
      <div><label className="label" htmlFor="email">Email</label><input id="email" className="input" type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></div>
      <div><label className="label" htmlFor="password">Password</label><input id="password" className="input" type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Your password"/></div>
      {err&&<p className="rounded-2xl bg-red-50 p-3 text-sm font-semibold text-red-700" role="alert">{err}</p>}
      <button className="btn-primary w-full" disabled={busy}>{busy?'Logging in…':'Log in'}</button>
    </form>
    <p className="mt-5 text-center text-sm font-semibold text-ink/60">New to LearnLoop? <Link to="/register" className="font-bold text-violet-deep hover:underline">Create an account</Link></p>
    </div></div>;
}
export function Register(){
  const {register,toast}=useApp();const nav=useNavigate();
  const [name,setName]=useState('');const [email,setEmail]=useState('');const [password,setPassword]=useState('');
  const [role,setRole]=useState<Role>('student');const [busy,setBusy]=useState(false);const [err,setErr]=useState('');
  const submit=async(e:React.FormEvent)=>{e.preventDefault();setErr('');
    if(name.trim().length<2){setErr('Name must be at least 2 characters.');return}
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){setErr('Enter a valid email address.');return}
    if(password.length<8){setErr('Password must be at least 8 characters.');return}
    setBusy(true);try{const u=await register(name.trim(),email.trim(),password,role);toast(`Account created — welcome, ${u.name}!`);nav(dest(u.role))}
    catch(e:any){setErr(e.message)}finally{setBusy(false)}};
  return <div className="mx-auto max-w-md px-4 py-14">
    <div className="card p-7"><span className="mx-auto flex h-14 w-14 items-center justify-center rounded-3xl bg-violet-deep text-amber-pop"><GraduationCap className="h-8 w-8"/></span>
    <h1 className="font-display mt-4 text-center text-2xl font-extrabold">Create your account</h1>
    <p className="mt-1 text-center text-sm text-ink/55">Free forever for this demo — no card required.</p>
    <div className="mt-6 grid grid-cols-2 gap-3" role="radiogroup" aria-label="Account type">
      {([['student',BookOpen,'I want to learn'],['instructor',Presentation,'I want to teach']] as const).map(([r,Icon,label])=>
        <button key={r} type="button" role="radio" aria-checked={role===r} onClick={()=>setRole(r)}
          className={`rounded-3xl border-2 p-4 text-left transition ${role===r?'border-violet-deep bg-violet-soft':'border-indigo-100 bg-white'}`}>
          <Icon className="h-6 w-6 text-violet-deep"/><span className="mt-2 block text-sm font-extrabold capitalize">{r}</span><span className="text-xs font-semibold text-ink/55">{label}</span></button>)}
    </div>
    <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
      <div><label className="label" htmlFor="name">Full name</label><input id="name" className="input" autoComplete="name" value={name} onChange={e=>setName(e.target.value)} placeholder="Your name"/></div>
      <div><label className="label" htmlFor="email">Email</label><input id="email" className="input" type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></div>
      <div><label className="label" htmlFor="password">Password (8+ characters)</label><input id="password" className="input" type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Choose a password"/></div>
      {err&&<p className="rounded-2xl bg-red-50 p-3 text-sm font-semibold text-red-700" role="alert">{err}</p>}
      <button className="btn-amber w-full" disabled={busy}>{busy?'Creating account…':'Create free account'}</button>
    </form>
    <p className="mt-5 text-center text-sm font-semibold text-ink/60">Already have an account? <Link to="/login" className="font-bold text-violet-deep hover:underline">Log in</Link></p>
    </div></div>;
}
