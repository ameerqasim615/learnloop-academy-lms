import { useEffect,useState } from 'react';
import { Link,useParams,useNavigate } from 'react-router-dom';
import { PlayCircle,Clock,BarChart3,Users,Globe,ClipboardCheck,Award,CheckCircle2,Lock,ShoppingCart } from 'lucide-react';
import { api,priceLabel,durationLabel,levelLabel,type Course } from '../lib/api';
import { useApp } from '../context/AppContext';
import CourseCard from '../components/CourseCard';
import { Stars,Avatar,ErrorState,Modal,ProgressBar } from '../components/ui';
export default function CourseDetail(){
  const {slug}=useParams();const {user,toast}=useApp();const nav=useNavigate();
  const [course,setCourse]=useState<Course|null>(null);const [err,setErr]=useState('');const [loading,setLoading]=useState(true);
  const [checkout,setCheckout]=useState(false);const [busy,setBusy]=useState(false);
  const [rating,setRating]=useState(5);const [comment,setComment]=useState('');const [reviewBusy,setReviewBusy]=useState(false);
  const load=()=>{setLoading(true);api<{data:Course}>(`/api/courses/${slug}`).then(r=>setCourse(r.data)).catch(e=>setErr(e.message)).finally(()=>setLoading(false))};
  useEffect(load,[slug]);
  const enroll=async()=>{if(!course)return;if(!user){nav('/login',{state:{from:`/courses/${slug}`}});return}
    setBusy(true);try{const r=await api<any>('/api/enrollments',{method:'POST',body:JSON.stringify({course_id:course.id})});
      toast(r.message);setCheckout(false);nav(`/learn/${course.id}`)}catch(e:any){toast(e.message,'error')}finally{setBusy(false)}};
  const submitReview=async(e:React.FormEvent)=>{e.preventDefault();if(!course)return;
    if(comment.trim().length<3){toast('Please write a short review (3+ characters).','error');return}
    setReviewBusy(true);try{const r=await api<any>('/api/reviews',{method:'POST',body:JSON.stringify({course_id:course.id,rating,comment})});
      toast(r.message);setComment('');load()}catch(e:any){toast(e.message,'error')}finally{setReviewBusy(false)}};
  if(loading)return <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6"><div className="skeleton h-72 rounded-[2rem]"/><div className="skeleton mt-6 h-8 w-1/2 rounded"/><div className="skeleton mt-3 h-4 w-2/3 rounded"/></div>;
  if(err||!course)return <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6"><ErrorState message={err||'Course not found.'} onRetry={load}/></div>;
  return <div>
    <section className="bg-gradient-to-br from-indigo-800 via-violet-deep to-fuchsia-600 text-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_380px]">
        <div>
          <nav className="text-sm font-semibold text-white/70"><Link to="/courses" className="hover:text-white">Courses</Link> / <Link to={`/courses?category=${course.category_slug}`} className="hover:text-white">{course.category_name}</Link></nav>
          <h1 className="font-display mt-3 text-4xl font-extrabold leading-tight">{course.title}</h1>
          <p className="mt-3 max-w-2xl text-lg text-white/85">{course.subtitle}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold">
            <span className="inline-flex items-center gap-2"><Stars value={course.rating||0}/>{(course.rating||0).toFixed(1)} ({course.reviews_count} reviews)</span>
            <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4"/>{course.students_count} students</span>
            <span className="inline-flex items-center gap-1.5"><BarChart3 className="h-4 w-4"/>{levelLabel(course.level)}</span>
            <span className="inline-flex items-center gap-1.5"><Globe className="h-4 w-4"/>{course.language||'English'}</span>
          </div>
          <Link to={`/instructors/${course.instructor_id}`} className="mt-5 inline-flex items-center gap-3 rounded-full bg-white/10 py-1.5 pl-1.5 pr-5 backdrop-blur transition hover:bg-white/20">
            <Avatar name={course.instructor_name} src={course.instructor_avatar}/><span className="text-sm"><span className="block font-bold">{course.instructor_name}</span><span className="text-white/70">{course.instructor_headline}</span></span></Link>
        </div>
        <aside className="card overflow-hidden text-ink lg:sticky lg:top-24">
          <div className="relative bg-gradient-to-br from-violet-deep to-fuchsia-500">{course.thumbnail_url&&<img src={course.thumbnail_url} alt={course.title} className="h-48 w-full object-cover" onError={e=>{(e.target as HTMLImageElement).style.opacity='0'}}/>}
            <span className="absolute inset-0 flex items-center justify-center"><PlayCircle className="h-14 w-14 text-white drop-shadow-lg"/></span></div>
          <div className="p-6">
            <div className="flex items-baseline gap-2"><span className={`font-display text-3xl font-extrabold ${course.price===0?'text-emerald-600':''}`}>{priceLabel(course.price)}</span>
            {course.price>0&&<span className="badge bg-amber-100 text-amber-700">Demo checkout</span>}</div>
            {course.enrolled?<>
              {course.progress_percent!==undefined&&<div className="mt-4"><ProgressBar percent={course.progress_percent}/><p className="mt-1 text-xs font-bold text-violet-deep">{course.progress_percent}% complete</p></div>}
              <Link to={`/learn/${course.id}`} className="btn-primary mt-4 w-full">Continue learning</Link></>
            :<button className="btn-amber mt-4 w-full" onClick={()=>user?setCheckout(true):nav('/login',{state:{from:`/courses/${slug}`}})}>
              <ShoppingCart className="h-4 w-4"/>{course.price===0?'Enroll for free':'Enroll now (demo)'}</button>}
            <ul className="mt-5 space-y-2.5 text-sm font-semibold text-ink/70">
              <li className="flex gap-2"><PlayCircle className="h-5 w-5 text-violet-deep"/>{course.lessons_count} on-demand demo lessons</li>
              <li className="flex gap-2"><Clock className="h-5 w-5 text-violet-deep"/>{durationLabel(course.duration_minutes)} total content</li>
              <li className="flex gap-2"><ClipboardCheck className="h-5 w-5 text-violet-deep"/>{course.quizzes?.length||0} scored quiz{(course.quizzes?.length||0)!==1?'zes':''}</li>
              <li className="flex gap-2"><Award className="h-5 w-5 text-violet-deep"/>Demo certificate at 100%</li>
              <li className="flex gap-2"><CheckCircle2 className="h-5 w-5 text-violet-deep"/>Progress tracking included</li>
            </ul>
          </div>
        </aside>
      </div>
    </section>
    <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_380px]">
      <div className="min-w-0 space-y-12">
        <section><h2 className="font-display text-2xl font-extrabold">About this course</h2><p className="mt-3 leading-relaxed text-ink/70">{course.description}</p></section>
        <section><h2 className="font-display text-2xl font-extrabold">Curriculum</h2>
          <p className="mt-1 text-sm font-semibold text-ink/55">{course.lessons_count} lessons • {durationLabel(course.duration_minutes)}</p>
          <ol className="card mt-4 divide-y divide-indigo-50 overflow-hidden">
            {(course.lessons||[]).map((l,i)=><li key={l.id} className="flex items-center gap-3 px-5 py-3.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-soft text-xs font-extrabold text-violet-deep">{i+1}</span>
              <span className="min-w-0 flex-1 truncate font-semibold">{l.title}</span>
              {l.is_preview?<span className="badge bg-emerald-100 text-emerald-700">Preview</span>:!course.enrolled&&<Lock className="h-4 w-4 shrink-0 text-ink/30"/>}
              <span className="shrink-0 text-xs font-bold text-ink/45">{l.duration_minutes} min</span></li>)}
          </ol>
          {(course.quizzes||[]).length>0&&<div className="mt-4 space-y-2">{course.quizzes!.map(q=><div key={q.id} className="card flex items-center gap-3 p-4"><ClipboardCheck className="h-6 w-6 shrink-0 text-amber-500"/><div className="min-w-0 flex-1"><p className="truncate font-bold">{q.title}</p><p className="text-xs font-semibold text-ink/55">{q.questions_count} questions • pass at {q.pass_percent}%</p></div>{course.enrolled&&<Link to={`/quiz/${q.id}`} className="btn-ghost !px-4 !py-2">Take quiz</Link>}</div>)}</div>}
        </section>
        {course.instructor&&<section><h2 className="font-display text-2xl font-extrabold">Your instructor</h2>
          <div className="card mt-4 flex flex-col gap-4 p-6 sm:flex-row"><Avatar name={course.instructor.name} src={course.instructor.avatar_url} size={84}/>
            <div><Link to={`/instructors/${course.instructor.id}`} className="font-display text-lg font-bold hover:text-violet-deep">{course.instructor.name}</Link>
            <p className="text-sm font-bold text-violet-deep">{course.instructor.headline}</p><p className="mt-2 text-sm leading-relaxed text-ink/65">{course.instructor.bio}</p></div></div></section>}
        <section><h2 className="font-display text-2xl font-extrabold">Student reviews</h2>
          {course.enrolled&&<form onSubmit={submitReview} className="card mt-4 p-5">
            <label className="label">Your rating</label>
            <div className="flex gap-1">{[1,2,3,4,5].map(i=><button type="button" key={i} aria-label={`${i} stars`} onClick={()=>setRating(i)} className="p-0.5"><Stars value={i<=rating?i:0} size={22}/></button>)}</div>
            <label className="label mt-3">Your review</label>
            <textarea className="input" rows={3} value={comment} onChange={e=>setComment(e.target.value)} placeholder="What did you enjoy or learn?" maxLength={1000}/>
            <button className="btn-primary mt-3" disabled={reviewBusy}>{reviewBusy?'Saving…':'Save review'}</button></form>}
          <div className="mt-4 space-y-3">
            {(course.reviews||[]).length===0&&<p className="text-sm font-semibold text-ink/55">No reviews yet — be the first enrolled student to review.</p>}
            {(course.reviews||[]).map(r=><article key={r.id} className="card p-5"><div className="flex items-center gap-3"><Avatar name={r.student_name} src={r.avatar_url}/><div><p className="text-sm font-bold">{r.student_name}</p><Stars value={r.rating} size={14}/></div></div><p className="mt-2 text-sm text-ink/70">{r.comment}</p></article>)}
          </div></section>
      </div>
      <aside className="min-w-0"><h2 className="font-display text-xl font-extrabold">Similar courses</h2>
        <div className="mt-4 space-y-5">{(course.similar||[]).map(c=><CourseCard key={c.id} course={c}/>)}{(course.similar||[]).length===0&&<p className="text-sm font-semibold text-ink/55">More courses coming soon.</p>}</div></aside>
    </div>
    {checkout&&<Modal title={course.price===0?'Confirm free enrollment':'Demo checkout'} onClose={()=>setCheckout(false)}>
      <div className="space-y-3 text-sm">
        <div className="flex justify-between font-semibold"><span>{course.title}</span><span>{priceLabel(course.price)}</span></div>
        <div className="flex justify-between border-t border-dashed border-indigo-100 pt-3 font-display text-lg font-extrabold"><span>Total due today</span><span>{course.price===0?'Free':'$0 (demo)'}</span></div>
        <p className="rounded-2xl bg-amber-50 p-3 font-semibold text-amber-800">This is a demo checkout for a portfolio project. No real payment is taken and no card details are collected.</p>
        <button className="btn-amber w-full" disabled={busy} onClick={enroll}>{busy?'Enrolling…':'Complete demo enrollment'}</button>
      </div></Modal>}
  </div>;
}
