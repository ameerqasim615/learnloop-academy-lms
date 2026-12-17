import { useEffect,useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen,ClipboardCheck,Award,CheckCircle2,XCircle,ArrowRight } from 'lucide-react';
import { api,type Course,type Attempt } from '../lib/api';
import { useApp } from '../context/AppContext';
import CourseCard from '../components/CourseCard';
import { ErrorState,EmptyState } from '../components/ui';
export default function Dashboard(){
  const {user}=useApp();
  const [courses,setCourses]=useState<Course[]>([]);const [attempts,setAttempts]=useState<Attempt[]>([]);const [certs,setCerts]=useState<Course[]>([]);
  const [err,setErr]=useState('');const [loading,setLoading]=useState(true);
  const load=()=>{setLoading(true);Promise.all([api<{data:Course[]}>('/api/me/courses'),api<{data:Attempt[]}>('/api/me/quiz-attempts'),api<{data:Course[]}>('/api/me/certificates')])
    .then(([c,a,ce])=>{setCourses(c.data);setAttempts(a.data);setCerts(ce.data)}).catch(e=>setErr(e.message)).finally(()=>setLoading(false))};
  useEffect(load,[]);
  const avg=courses.length?Math.round(courses.reduce((a,c)=>a+(c.progress_percent||0),0)/courses.length):0;
  return <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
    <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-600">Student dashboard</p>
    <h1 className="font-display mt-1 text-4xl font-extrabold">Hi, {user?.name?.split(' ')[0]} 👋</h1>
    <p className="mt-2 text-ink/60">Your courses, progress, quiz results and certificates — all from the database.</p>
    {err?<div className="mt-8"><ErrorState message={err} onRetry={load}/></div>:<>
    <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {[[BookOpen,courses.length,'Enrolled courses'],[CheckCircle2,`${avg}%`,'Average progress'],[ClipboardCheck,attempts.length,'Quiz attempts'],[Award,certs.length,'Certificates']].map(([Icon,v,l]:any)=>
        <div key={l} className="card flex items-center gap-4 p-5"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-soft text-violet-deep"><Icon className="h-6 w-6"/></span>
        <span><span className="font-display block text-2xl font-extrabold">{loading?'—':v}</span><span className="text-xs font-extrabold uppercase tracking-wider text-ink/50">{l}</span></span></div>)}
    </div>
    <section className="mt-10"><div className="flex items-center justify-between gap-3"><h2 className="font-display text-2xl font-extrabold">My courses</h2><Link to="/courses" className="btn-ghost">Browse more <ArrowRight className="h-4 w-4"/></Link></div>
      {loading?<div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3].map(i=><div key={i} className="skeleton h-72 rounded-[1.75rem]"/>)}</div>
      :courses.length===0?<div className="mt-5"><EmptyState title="No courses yet" text="Enroll in your first course to start learning." action={<Link to="/courses" className="btn-primary">Explore courses</Link>}/></div>
      :<div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{courses.map(c=><CourseCard key={c.id} course={c}/>)}</div>}
    </section>
    <div className="mt-10 grid gap-8 lg:grid-cols-2">
      <section><h2 className="font-display text-2xl font-extrabold">Quiz results</h2>
        {attempts.length===0?<p className="card mt-4 p-5 text-sm font-semibold text-ink/55">No quiz attempts yet. Open a course and take its knowledge-check quiz.</p>
        :<div className="card mt-4 divide-y divide-indigo-50 overflow-hidden">{attempts.slice(0,8).map(a=><div key={a.id} className="flex items-center gap-3 px-5 py-3.5">
          {a.passed?<CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-500"/>:<XCircle className="h-6 w-6 shrink-0 text-red-500"/>}
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{a.quiz_title}</p><p className="truncate text-xs font-semibold text-ink/50">{a.course_title} • {new Date(a.created_at.replace(' ','T')+'Z').toLocaleDateString()}</p></div>
          <span className={`badge ${a.passed?'bg-emerald-100 text-emerald-700':'bg-red-100 text-red-700'}`}>{a.score}/{a.total} • {a.percent}%</span></div>)}</div>}
      </section>
      <section><h2 className="font-display text-2xl font-extrabold">Certificates</h2>
        {certs.length===0?<p className="card mt-4 p-5 text-sm font-semibold text-ink/55">Complete 100% of a course to unlock its demo certificate.</p>
        :<div className="mt-4 space-y-3">{certs.map(c=><div key={c.id} className="card flex items-center gap-4 p-5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-600"><Award className="h-6 w-6"/></span>
          <div className="min-w-0 flex-1"><p className="truncate font-bold">{c.title}</p><p className="text-xs font-semibold text-ink/50">Demo certificate • 100% complete</p></div>
          <Link to={`/certificate/${c.id}`} className="btn-amber !px-4 !py-2">View</Link></div>)}</div>}
      </section>
    </div></>}
  </div>;
}
