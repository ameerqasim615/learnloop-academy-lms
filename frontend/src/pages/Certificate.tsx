import { useEffect,useState } from 'react';
import { Link,useParams } from 'react-router-dom';
import { Award,Printer,GraduationCap } from 'lucide-react';
import { api } from '../lib/api';
import { ErrorState } from '../components/ui';
interface Cert{student_name:string;course_title:string;instructor_name:string;completed_at:string;certificate_id:string;demo:boolean}
export default function Certificate(){
  const {courseId}=useParams();const [cert,setCert]=useState<Cert|null>(null);const [err,setErr]=useState('');
  useEffect(()=>{api<{data:Cert}>(`/api/certificate/${courseId}`).then(r=>setCert(r.data)).catch(e=>setErr(e.message))},[courseId]);
  if(err)return <div className="mx-auto max-w-3xl px-4 py-14"><ErrorState message={err}/><p className="mt-4 text-center"><Link to={`/learn/${courseId}`} className="btn-primary">Continue the course</Link></p></div>;
  if(!cert)return <div className="mx-auto max-w-3xl px-4 py-10"><div className="skeleton h-96 rounded-[2rem]"/></div>;
  const date=new Date(cert.completed_at.replace(' ','T')+(cert.completed_at.includes('Z')?'':'Z')).toLocaleDateString(undefined,{year:'numeric',month:'long',day:'numeric'});
  return <div className="mx-auto max-w-4xl px-4 py-10">
    <div className="relative overflow-hidden rounded-[2rem] border-4 border-amber-pop bg-white p-8 text-center shadow-2xl sm:p-12">
      <div className="pointer-events-none absolute -left-16 -top-16 h-48 w-48 rounded-full bg-violet-soft"/><div className="pointer-events-none absolute -bottom-16 -right-16 h-48 w-48 rounded-full bg-amber-100"/>
      <div className="relative">
        <span className="badge bg-amber-100 text-amber-700">Demo certificate</span>
        <GraduationCap className="mx-auto mt-4 h-12 w-12 text-violet-deep"/>
        <p className="mt-2 text-xs font-extrabold uppercase tracking-[0.3em] text-ink/45">LearnLoop Academy</p>
        <h1 className="font-display mt-3 text-3xl font-extrabold sm:text-4xl">Certificate of Completion</h1>
        <p className="mt-5 text-sm font-semibold text-ink/55">This is to certify that</p>
        <p className="font-display mt-1 text-3xl font-extrabold text-violet-deep">{cert.student_name}</p>
        <p className="mt-3 text-sm font-semibold text-ink/55">has successfully completed 100% of the course</p>
        <p className="font-display mt-1 text-xl font-bold">{cert.course_title}</p>
        <div className="mx-auto mt-8 grid max-w-lg gap-4 text-sm sm:grid-cols-3">
          <div><p className="font-bold">{cert.instructor_name}</p><p className="text-xs font-extrabold uppercase tracking-wider text-ink/45">Instructor</p></div>
          <div><Award className="mx-auto h-9 w-9 fill-amber-pop text-amber-600"/><p className="text-xs font-extrabold uppercase tracking-wider text-ink/45">Well done!</p></div>
          <div><p className="font-bold">{date}</p><p className="text-xs font-extrabold uppercase tracking-wider text-ink/45">Completed</p></div>
        </div>
        <p className="mt-6 text-xs font-semibold text-ink/40">Certificate ID: {cert.certificate_id} • Demo certificate for a portfolio LMS — not an accredited qualification.</p>
      </div>
    </div>
    <div className="mt-6 flex flex-wrap justify-center gap-3">
      <button className="btn-primary" onClick={()=>window.print()}><Printer className="h-4 w-4"/>Print / save PDF</button>
      <Link to="/dashboard" className="btn-ghost">Back to dashboard</Link>
    </div>
  </div>;
}
