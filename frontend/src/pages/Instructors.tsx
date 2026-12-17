import { useEffect,useState } from 'react';
import { Link,useParams } from 'react-router-dom';
import { BookOpen,Users } from 'lucide-react';
import { api,type Instructor } from '../lib/api';
import CourseCard from '../components/CourseCard';
import { Avatar,Stars,ErrorState,EmptyState } from '../components/ui';
export function Instructors(){
  const [data,setData]=useState<Instructor[]>([]);const [err,setErr]=useState('');const [loading,setLoading]=useState(true);
  const load=()=>{setLoading(true);api<{data:Instructor[]}>('/api/instructors').then(r=>setData(r.data)).catch(e=>setErr(e.message)).finally(()=>setLoading(false))};
  useEffect(load,[]);
  return <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
    <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-600">Our teachers</p>
    <h1 className="font-display mt-1 text-4xl font-extrabold">Instructors</h1>
    <p className="mt-2 max-w-2xl text-ink/60">Practitioners who teach in small, friendly steps. Open a profile to see their courses.</p>
    <div className="mt-8">{loading?<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3].map(i=><div key={i} className="card p-6"><div className="skeleton mx-auto h-20 w-20 rounded-full"/><div className="skeleton mx-auto mt-4 h-4 w-1/2 rounded"/></div>)}</div>
    :err?<ErrorState message={err} onRetry={load}/>
    :data.length===0?<EmptyState title="No instructors yet" text="Instructors will appear here once they publish courses."/>
    :<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{data.map(i=><Link key={i.id} to={`/instructors/${i.id}`} className="card p-6 text-center transition hover:-translate-y-0.5">
      <div className="flex justify-center"><Avatar name={i.name} src={i.avatar_url} size={84}/></div>
      <h2 className="font-display mt-3 text-lg font-bold">{i.name}</h2><p className="text-sm font-bold text-violet-deep">{i.headline}</p>
      <div className="mt-2 flex justify-center"><Stars value={i.rating||0}/></div>
      <p className="mt-2 line-clamp-3 text-sm text-ink/55">{i.bio}</p>
      <p className="mt-4 flex justify-center gap-4 text-xs font-extrabold text-ink/50"><span className="inline-flex items-center gap-1"><BookOpen className="h-4 w-4"/>{i.courses_count} courses</span><span className="inline-flex items-center gap-1"><Users className="h-4 w-4"/>{i.students_count} students</span></p></Link>)}</div>}</div>
  </div>;
}
export function InstructorDetail(){
  const {id}=useParams();const [data,setData]=useState<Instructor|null>(null);const [err,setErr]=useState('');
  useEffect(()=>{api<{data:Instructor}>(`/api/instructors/${id}`).then(r=>setData(r.data)).catch(e=>setErr(e.message))},[id]);
  if(err)return <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6"><ErrorState message={err}/></div>;
  if(!data)return <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6"><div className="skeleton h-48 rounded-[2rem]"/></div>;
  return <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
    <div className="card flex flex-col items-start gap-5 bg-gradient-to-br from-white to-violet-soft p-7 sm:flex-row sm:items-center">
      <Avatar name={data.name} src={data.avatar_url} size={104}/>
      <div><p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-600">Instructor</p>
      <h1 className="font-display mt-1 text-3xl font-extrabold">{data.name}</h1>
      <p className="font-bold text-violet-deep">{data.headline}</p>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink/65">{data.bio}</p>
      <p className="mt-3 flex gap-4 text-xs font-extrabold text-ink/50"><span className="inline-flex items-center gap-1"><BookOpen className="h-4 w-4"/>{data.courses?.length||0} courses</span><span className="inline-flex items-center gap-1"><Users className="h-4 w-4"/>{data.students_count} students</span></p></div>
    </div>
    <h2 className="font-display mt-10 text-2xl font-extrabold">Courses by {data.name}</h2>
    {(data.courses||[]).length===0?<div className="mt-5"><EmptyState title="No published courses" text="This instructor has not published a course yet."/></div>
    :<div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{data.courses!.map(c=><CourseCard key={c.id} course={c}/>)}</div>}
  </div>;
}
