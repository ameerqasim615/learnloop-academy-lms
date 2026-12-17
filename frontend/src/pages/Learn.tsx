import { useEffect,useState } from 'react';
import { Link,useParams } from 'react-router-dom';
import { PlayCircle,CheckCircle2,Circle,Clock,ClipboardCheck,Award,ChevronLeft,MonitorPlay } from 'lucide-react';
import { api,type Course } from '../lib/api';
import { useApp } from '../context/AppContext';
import { ErrorState,ProgressBar } from '../components/ui';
export default function Learn(){
  const {courseId}=useParams();const {toast}=useApp();
  const [course,setCourse]=useState<Course|null>(null);const [err,setErr]=useState('');const [activeId,setActiveId]=useState<number|null>(null);const [busy,setBusy]=useState(false);
  const load=()=>api<{data:Course}>(`/api/learn/${courseId}`).then(r=>{setCourse(r.data);
    setActiveId(prev=>prev??(r.data.lessons?.find(l=>!l.completed)?.id??r.data.lessons?.[0]?.id??null))}).catch(e=>setErr(e.message));
  useEffect(()=>{load()},[courseId]);
  if(err)return <div className="mx-auto max-w-4xl px-4 py-14"><ErrorState message={err}/><p className="mt-4 text-center"><Link to="/courses" className="btn-primary">Browse courses</Link></p></div>;
  if(!course)return <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6"><div className="skeleton h-96 rounded-[2rem]"/></div>;
  const active=course.lessons?.find(l=>l.id===activeId)||course.lessons?.[0];
  const toggle=async()=>{if(!active)return;setBusy(true);
    try{const r=await api<any>(`/api/lessons/${active.id}/complete`,{method:'POST',body:JSON.stringify({completed:!active.completed})});
      toast(r.message);await load()}catch(e:any){toast(e.message,'error')}finally{setBusy(false)}};
  const embed=active?.video_url&&/youtube\.com|youtu\.be/.test(active.video_url)
    ?`https://www.youtube-nocookie.com/embed/${active.video_url.split(/[=/]/).pop()}`:null;
  return <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
    <Link to="/dashboard" className="inline-flex items-center gap-1 text-sm font-bold text-violet-deep hover:underline"><ChevronLeft className="h-4 w-4"/>My dashboard</Link>
    <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0"><h1 className="font-display text-3xl font-extrabold">{course.title}</h1><p className="mt-1 text-sm font-semibold text-ink/55">by {course.instructor_name} • {course.completed_lessons}/{course.total_lessons} lessons complete</p></div>
      {(course.progress_percent||0)===100&&<Link to={`/certificate/${course.id}`} className="btn-amber"><Award className="h-4 w-4"/>View demo certificate</Link>}
    </div>
    <div className="mt-4 flex items-center gap-3"><div className="flex-1"><ProgressBar percent={course.progress_percent||0}/></div><span className="font-display font-extrabold text-violet-deep">{course.progress_percent||0}%</span></div>
    <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
      <section className="min-w-0">
        <div className="relative aspect-video overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-indigo-800 via-violet-deep to-fuchsia-600 shadow-xl">
          {embed?<iframe title={active?.title} src={embed} className="absolute inset-0 h-full w-full" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen/>
          :<div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-white">
            <MonitorPlay className="h-16 w-16 text-amber-pop"/><p className="font-display mt-3 text-xl font-bold">{active?.title||'Lesson'}</p>
            <p className="mt-1 max-w-md text-sm text-white/75">Demo video placeholder — this portfolio LMS ships without hosted video files. Read the lesson notes below, then mark it complete.</p>
            <span className="badge mt-3 bg-white/15 text-amber-200">Demo lesson</span></div>}
        </div>
        {active&&<article className="card mt-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-extrabold">{active.title}</h2>
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-ink/50"><Clock className="h-4 w-4"/>{active.duration_minutes} min</span></div>
          <p className="mt-3 leading-relaxed text-ink/70">{active.content||'Lesson notes will appear here.'}</p>
          <button className={active.completed?'btn-ghost mt-5':'btn-primary mt-5'} disabled={busy} onClick={toggle}>
            {active.completed?<><CheckCircle2 className="h-4 w-4 text-emerald-500"/>Completed — tap to undo</>:<><Circle className="h-4 w-4"/>Mark lesson complete</>}</button>
        </article>}
        {(course.quizzes||[]).length>0&&<section className="mt-6"><h2 className="font-display text-xl font-extrabold">Course quizzes</h2>
          <div className="mt-3 space-y-3">{course.quizzes!.map(q=><div key={q.id} className="card flex flex-wrap items-center gap-3 p-5">
            <ClipboardCheck className="h-7 w-7 shrink-0 text-amber-500"/>
            <div className="min-w-0 flex-1"><p className="font-bold">{q.title}</p><p className="text-xs font-semibold text-ink/55">{q.questions_count} questions • pass at {q.pass_percent}%{q.best_percent!=null?` • your best: ${q.best_percent}%`:''}</p></div>
            <Link to={`/quiz/${q.id}`} className="btn-amber !px-4 !py-2">Take quiz</Link></div>)}</div></section>}
      </section>
      <aside className="min-w-0"><div className="card overflow-hidden lg:sticky lg:top-24">
        <h2 className="font-display border-b border-indigo-50 px-5 py-4 font-extrabold">Course content</h2>
        <ol className="max-h-[70vh] divide-y divide-indigo-50 overflow-y-auto">
          {(course.lessons||[]).map((l,i)=><li key={l.id}><button onClick={()=>setActiveId(l.id)} aria-current={active?.id===l.id}
            className={`flex w-full items-center gap-3 px-5 py-3.5 text-left transition ${active?.id===l.id?'bg-violet-soft':'hover:bg-mist'}`}>
            {l.completed?<CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500"/>:<PlayCircle className="h-5 w-5 shrink-0 text-violet-deep"/>}
            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{i+1}. {l.title}</span><span className="text-xs font-semibold text-ink/45">{l.duration_minutes} min{l.completed?' • done':''}</span></span></button></li>)}
          {(course.lessons||[]).length===0&&<li className="px-5 py-4 text-sm font-semibold text-ink/55">No lessons yet — check back soon.</li>}
        </ol></div></aside>
    </div>
  </div>;
}
