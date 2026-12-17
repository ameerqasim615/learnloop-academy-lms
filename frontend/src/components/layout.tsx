import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { GraduationCap, Menu, X, LayoutDashboard, LogOut } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../context/AppContext';
const linkCls=({isActive}:{isActive:boolean})=>`rounded-full px-4 py-2 text-sm font-bold transition ${isActive?'bg-violet-soft text-violet-deep':'text-ink/70 hover:text-violet-deep'}`;
export function Logo(){return <Link to="/" className="flex items-center gap-2.5"><span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-deep text-amber-pop shadow-lg shadow-indigo-600/30"><GraduationCap className="h-6 w-6"/></span><span className="font-display text-lg font-extrabold leading-none">Learn<span className="text-violet-deep">Loop</span><span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-ink/45">Academy</span></span></Link>}
export default function Layout(){
  const {user,logout}=useApp();const [open,setOpen]=useState(false);const nav=useNavigate();
  const dash=user?.role==='admin'?'/admin':user?.role==='instructor'?'/instructor':'/dashboard';
  return <div className="flex min-h-screen flex-col overflow-x-clip">
    <header className="sticky top-0 z-50 border-b border-indigo-100 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
        <Logo/>
        <nav className="ml-6 hidden items-center gap-1 lg:flex" aria-label="Main">
          <NavLink to="/" end className={linkCls}>Home</NavLink><NavLink to="/courses" className={linkCls}>Courses</NavLink><NavLink to="/instructors" className={linkCls}>Instructors</NavLink>
        </nav>
        <div className="ml-auto hidden items-center gap-2 lg:flex">
          {user?<>
            <Link to={dash} className="btn-ghost !py-2"><LayoutDashboard className="h-4 w-4"/>My dashboard</Link>
            <span className="badge bg-violet-soft text-violet-deep">{user.role}</span>
            <button className="btn-ghost !py-2" onClick={()=>{logout();nav('/')}}><LogOut className="h-4 w-4"/>Log out</button>
          </>:<><Link to="/login" className="btn-ghost !py-2">Log in</Link><Link to="/register" className="btn-amber !py-2">Start learning</Link></>}
        </div>
        <button className="ml-auto rounded-full bg-violet-soft p-2.5 text-violet-deep lg:hidden" aria-label="Toggle menu" onClick={()=>setOpen(!open)}>{open?<X className="h-5 w-5"/>:<Menu className="h-5 w-5"/>}</button>
      </div>
      {open&&<nav className="space-y-1 border-t border-indigo-100 px-4 py-3 lg:hidden" aria-label="Mobile">
        {[['/','Home'],['/courses','Courses'],['/instructors','Instructors']].map(([to,label])=><NavLink key={to} to={to} end={to==='/'} onClick={()=>setOpen(false)} className={({isActive})=>`block rounded-2xl px-4 py-2.5 font-bold ${isActive?'bg-violet-soft text-violet-deep':'text-ink/70'}`}>{label}</NavLink>)}
        {user?<><Link to={dash} onClick={()=>setOpen(false)} className="block rounded-2xl px-4 py-2.5 font-bold text-ink/70">My dashboard ({user.role})</Link>
          <button onClick={()=>{logout();setOpen(false);nav('/')}} className="block w-full rounded-2xl px-4 py-2.5 text-left font-bold text-red-600">Log out</button></>
        :<div className="flex gap-2 pt-2"><Link to="/login" onClick={()=>setOpen(false)} className="btn-ghost flex-1">Log in</Link><Link to="/register" onClick={()=>setOpen(false)} className="btn-amber flex-1">Start learning</Link></div>}
      </nav>}
    </header>
    <main className="flex-1"><Outlet/></main>
    <footer className="mt-16 bg-ink text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div className="md:col-span-2"><div className="[&_span]:!text-white"><Logo/></div>
          <p className="mt-4 max-w-sm text-sm text-white/65">Friendly, practical online courses with guided lessons, quizzes and progress tracking. A portfolio demo LMS — demo checkout, no real payments.</p></div>
        <div><h4 className="font-display font-bold text-amber-pop">Learn</h4><ul className="mt-3 space-y-2 text-sm text-white/70">
          <li><Link className="hover:text-white" to="/courses">All courses</Link></li><li><Link className="hover:text-white" to="/instructors">Instructors</Link></li><li><Link className="hover:text-white" to="/register">Create account</Link></li></ul></div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/45">© {new Date().getFullYear()} LearnLoop Academy — demo project built on free Cloudflare tiers.</div>
    </footer></div>;
}
