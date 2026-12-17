import { useEffect,useState } from 'react';
import { Link,useNavigate } from 'react-router-dom';
import { Search,Code2,Palette,BarChart3,Briefcase,Languages,Sparkles,BookOpen,PlayCircle,ClipboardCheck,Award,Users,Star,ArrowRight,CheckCircle2 } from 'lucide-react';
import { api,type Course,type Category,type Instructor } from '../lib/api';
import CourseCard from '../components/CourseCard';
import { SkeletonCards,ErrorState,Stars,Avatar } from '../components/ui';
const icons:any={code:Code2,palette:Palette,chart:BarChart3,briefcase:Briefcase,languages:Languages,sparkles:Sparkles,book:BookOpen};
interface Meta{categories:Category[];stats:any;testimonials:any[];instructors:Instructor[]}
export default function Home(){
  const [meta,setMeta]=useState<Meta|null>(null);const [featured,setFeatured]=useState<Course[]>([]);
  const [err,setErr]=useState('');const [loading,setLoading]=useState(true);const [q,setQ]=useState('');const nav=useNavigate();
  const load=()=>{setLoading(true);setErr('');Promise.all([api<Meta>('/api/meta'),api<{data:Course[]}>('/api/courses?featured=1&limit=6&sort=popular')])
    .then(([m,c])=>{setMeta(m);setFeatured(c.data)}).catch(e=>setErr(e.message)).finally(()=>setLoading(false))};
  useEffect(load,[]);
  const s=meta?.stats||{};
  return <div>
    <section className="relative overflow-hidden bg-gradient-to-br from-indigo-700 via-violet-deep to-fuchsia-600 text-white">
      <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-amber-pop/25 blur-3xl"/><div className="pointer-events-none absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-sky-400/25 blur-3xl"/>
      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
        <div className="rise">
          <span className="badge bg-white/15 text-amber-200">🎓 Friendly online learning</span>
          <h1 className="font-display mt-4 text-4xl font-extrabold leading-[1.08] sm:text-5xl">Learn skills that move you <span className="text-amber-pop">forward</span>, one small lesson at a time.</h1>
          <p className="mt-4 max-w-xl text-lg text-white/80">Practical courses in development, design, data and business — with guided lessons, quizzes, progress tracking and demo certificates.</p>
          <form className="mt-7 flex max-w-lg items-center gap-2 rounded-full bg-white p-1.5 shadow-2xl" onSubmit={e=>{e.preventDefault();nav(`/courses${q?`?search=${encodeURIComponent(q)}`:''}`)}}>
            <Search className="ml-3 h-5 w-5 shrink-0 text-ink/40"/>
            <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search courses… e.g. React" aria-label="Search courses" className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-ink outline-none placeholder:text-ink/40"/>
            <button className="btn-amber shrink-0 !px-5 !py-2.5">Search</button>
          </form>
          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-white/85">
            {['Free courses included','Learn at your pace','Quizzes & certificates'].map(t=><span key={t} className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-amber-pop"/>{t}</span>)}
          </div>
        </div>
        <div className="rise relative hidden lg:block">
          <img src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1100&q=80" alt="Students learning together with laptops" className="aspect-[4/3] w-full rounded-[2rem] object-cover shadow-2xl ring-4 ring-white/25"/>
          <div className="card absolute -bottom-6 -left-6 flex items-center gap-3 p-4 text-ink"><span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-600"><Award className="h-6 w-6"/></span><div><p className="font-display font-extrabold">{s.enrollments??'—'} enrollments</p><p className="text-xs font-semibold text-ink/55">and counting, from real database stats</p></div></div>
        </div>
      </div>
    </section>
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="card -mt-8 relative z-10 grid grid-cols-2 gap-4 p-6 text-center md:grid-cols-4">
        {[[s.courses,'Courses'],[s.lessons,'Lessons'],[s.students,'Students'],[s.avg_rating?`${s.avg_rating} ★`:'—','Average rating']].map(([v,l])=><div key={l as string}><p className="font-display text-2xl font-extrabold text-violet-deep sm:text-3xl">{v??'—'}</p><p className="text-xs font-extrabold uppercase tracking-wider text-ink/50">{l}</p></div>)}
      </div>
    </section>
    {err?<section className="mx-auto max-w-7xl px-4 py-14 sm:px-6"><ErrorState message={err} onRetry={load}/></section>:<>
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-600">Browse by topic</p><h2 className="font-display mt-1 text-3xl font-extrabold">Course categories</h2></div><Link to="/courses" className="btn-ghost">All courses <ArrowRight className="h-4 w-4"/></Link></div>
      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(meta?.categories||[]).map(cat=>{const Icon=icons[cat.icon]||BookOpen;return <Link key={cat.id} to={`/courses?category=${cat.slug}`} className="card group flex gap-4 p-5 transition hover:-translate-y-0.5 hover:border-indigo-300">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-soft text-violet-deep transition group-hover:bg-violet-deep group-hover:text-amber-pop"><Icon className="h-6 w-6"/></span>
          <span><span className="font-display font-bold">{cat.name}</span><span className="mt-0.5 block text-sm text-ink/55">{cat.description}</span><span className="mt-1 block text-xs font-extrabold text-violet-deep">{cat.courses_count} course{(cat.courses_count||0)!==1?'s':''}</span></span></Link>})}
      </div>
    </section>
    <section className="bg-white py-14"><div className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-600">Loved by learners</p><h2 className="font-display mt-1 text-3xl font-extrabold">Featured & popular courses</h2></div><Link to="/courses" className="btn-primary">Explore all <ArrowRight className="h-4 w-4"/></Link></div>
      <div className="mt-7">{loading?<SkeletonCards/>:<div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{featured.map(c=><CourseCard key={c.id} course={c}/>)}</div>}</div>
    </div></section>
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
      <p className="text-center text-xs font-extrabold uppercase tracking-[0.2em] text-amber-600">Simple by design</p>
      <h2 className="font-display mt-1 text-center text-3xl font-extrabold">How LearnLoop works</h2>
      <div className="mt-8 grid gap-5 md:grid-cols-3">
        {[[PlayCircle,'1. Pick a course','Browse categories, read reviews and enroll — free courses instantly, paid courses via clearly-labelled demo checkout.'],
          [ClipboardCheck,'2. Learn & test yourself','Watch demo lessons, mark them complete, track your progress bar and take scored quizzes.'],
          [Award,'3. Earn your certificate','Finish 100% of a course to unlock a demo certificate and show off your new skill.']].map(([Icon,t,d]:any)=>
          <div key={t} className="card p-6 text-center"><span className="mx-auto flex h-14 w-14 items-center justify-center rounded-3xl bg-gradient-to-br from-violet-deep to-fuchsia-500 text-white shadow-lg"><Icon className="h-7 w-7"/></span>
          <h3 className="font-display mt-4 text-lg font-bold">{t}</h3><p className="mt-1 text-sm text-ink/60">{d}</p></div>)}
      </div>
    </section>
    <section className="bg-violet-soft/60 py-14"><div className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-600">Learn from practitioners</p><h2 className="font-display mt-1 text-3xl font-extrabold">Meet your instructors</h2></div><Link to="/instructors" className="btn-ghost">All instructors <ArrowRight className="h-4 w-4"/></Link></div>
      <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {(meta?.instructors||[]).map(i=><Link key={i.id} to={`/instructors/${i.id}`} className="card p-6 text-center transition hover:-translate-y-0.5">
          <div className="flex justify-center"><Avatar name={i.name} src={i.avatar_url} size={76}/></div>
          <h3 className="font-display mt-3 font-bold">{i.name}</h3><p className="text-sm font-semibold text-violet-deep">{i.headline}</p>
          <p className="mt-2 line-clamp-2 text-sm text-ink/55">{i.bio}</p>
          <p className="mt-3 inline-flex items-center gap-3 text-xs font-extrabold text-ink/50"><span className="inline-flex items-center gap-1"><BookOpen className="h-3.5 w-3.5"/>{i.courses_count} courses</span><span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5"/>{i.students_count} students</span></p></Link>)}
      </div>
    </div></section>
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
      <p className="text-center text-xs font-extrabold uppercase tracking-[0.2em] text-amber-600">Student reviews</p>
      <h2 className="font-display mt-1 text-center text-3xl font-extrabold">What learners say</h2>
      <div className="mt-8 grid gap-5 md:grid-cols-3">
        {(meta?.testimonials||[]).slice(0,3).map((t:any,i:number)=><figure key={i} className="card p-6"><Stars value={t.rating}/>
          <blockquote className="mt-3 text-sm leading-relaxed text-ink/75">“{t.comment}”</blockquote>
          <figcaption className="mt-4 flex items-center gap-3"><Avatar name={t.student_name} src={t.avatar_url}/><span><span className="block text-sm font-bold">{t.student_name}</span><Link to={`/courses/${t.course_slug}`} className="text-xs font-semibold text-violet-deep hover:underline">{t.course_title}</Link></span></figcaption></figure>)}
      </div>
      <div className="relative mt-14 overflow-hidden rounded-[2rem] bg-gradient-to-r from-indigo-700 to-fuchsia-600 px-6 py-12 text-center text-white">
        <Star className="mx-auto h-8 w-8 fill-amber-pop text-amber-pop"/>
        <h2 className="font-display mt-3 text-3xl font-extrabold">Your next skill is one lesson away</h2>
        <p className="mx-auto mt-2 max-w-md text-white/80">Create a free account and start a course today — no card, no real payment, ever.</p>
        <Link to="/register" className="btn-amber mt-6">Create free account <ArrowRight className="h-4 w-4"/></Link>
      </div>
    </section></>}
  </div>;
}
