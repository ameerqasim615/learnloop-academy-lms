import { useEffect,useState } from 'react';
import { Link } from 'react-router-dom';
import { LayoutDashboard,BookOpen,Users,Plus,Pencil,Trash2,Settings2,Search } from 'lucide-react';
import { api,qs,priceLabel,levelLabel,type Course,type Category,type Paged } from '../lib/api';
import { useApp } from '../context/AppContext';
import DashShell,{StatCards} from '../components/DashShell';
import { CourseFormModal,ManageCourseModal } from '../components/CourseEditor';
import { ErrorState,EmptyState,Pagination,ProgressBar } from '../components/ui';
export default function Instructor(){
  const {user,toast}=useApp();
  const [tab,setTab]=useState('overview');const [stats,setStats]=useState<any>(null);
  const [courses,setCourses]=useState<Course[]>([]);const [cats,setCats]=useState<Category[]>([]);
  const [students,setStudents]=useState<Paged<any>|null>(null);const [search,setSearch]=useState('');const [page,setPage]=useState(1);
  const [err,setErr]=useState('');const [form,setForm]=useState<{open:boolean;course?:Course|null}>({open:false});const [manageId,setManageId]=useState<number|null>(null);
  const load=()=>{Promise.all([api<any>('/api/instructor/stats'),api<{data:Course[]}>('/api/instructor/courses'),api<any>('/api/meta')])
    .then(([s,c,m])=>{setStats(s.stats);setCourses(c.data);setCats(m.categories)}).catch(e=>setErr(e.message))};
  const loadStudents=()=>api<Paged<any>>(`/api/instructor/students${qs({search,page,limit:10})}`).then(setStudents).catch(e=>toast(e.message,'error'));
  useEffect(load,[]);useEffect(()=>{if(tab==='students')loadStudents()},[tab,page]);
  const delCourse=(c:Course)=>{if(confirm(`Delete "${c.title}" and all its lessons/quizzes?`))
    api(`/api/courses/${c.id}`,{method:'DELETE'}).then((r:any)=>{toast(r.message);load()}).catch(e=>toast(e.message,'error'))};
  const courseTable=<div className="card overflow-x-auto"><table className="w-full min-w-[720px]">
    <thead className="border-b border-indigo-50 bg-mist"><tr><th className="th">Course</th><th className="th">Category</th><th className="th">Level</th><th className="th">Price</th><th className="th">Students</th><th className="th">Status</th><th className="th">Actions</th></tr></thead>
    <tbody className="divide-y divide-indigo-50">{courses.map(c=><tr key={c.id}>
      <td className="td"><Link to={`/courses/${c.slug}`} className="font-bold hover:text-violet-deep">{c.title}</Link><span className="block text-xs font-semibold text-ink/45">{c.lessons_count} lessons</span></td>
      <td className="td">{c.category_name}</td><td className="td">{levelLabel(c.level)}</td><td className="td font-bold">{priceLabel(c.price)}</td><td className="td">{c.students_count}</td>
      <td className="td"><span className={`badge ${c.status==='published'?'bg-emerald-100 text-emerald-700':'bg-amber-100 text-amber-700'}`}>{c.status}</span></td>
      <td className="td"><div className="flex gap-1.5">
        <button aria-label={`Manage lessons and quizzes for ${c.title}`} title="Lessons & quizzes" className="rounded-full bg-amber-100 p-2 text-amber-700" onClick={()=>setManageId(c.id)}><Settings2 className="h-4 w-4"/></button>
        <button aria-label={`Edit ${c.title}`} className="rounded-full bg-violet-soft p-2 text-violet-deep" onClick={()=>setForm({open:true,course:c})}><Pencil className="h-4 w-4"/></button>
        <button aria-label={`Delete ${c.title}`} className="rounded-full bg-red-50 p-2 text-red-600" onClick={()=>delCourse(c)}><Trash2 className="h-4 w-4"/></button>
      </div></td></tr>)}</tbody></table>
    {courses.length===0&&<p className="p-6 text-center text-sm font-semibold text-ink/55">No courses yet — create your first one.</p>}</div>;
  return <DashShell title={`Instructor studio`} subtitle={`Welcome, ${user?.name}. Manage your courses, lessons, quizzes and students.`}
    tabs={[{id:'overview',label:'Overview',icon:LayoutDashboard},{id:'courses',label:'My courses',icon:BookOpen},{id:'students',label:'Enrolled students',icon:Users}]}
    active={tab} onTab={setTab}>
    {err?<ErrorState message={err} onRetry={load}/>:<>
    {tab==='overview'&&<div className="space-y-6">
      <StatCards items={[[BookOpen,stats?.courses??'—','My courses'],[Users,stats?.students??'—','Enrollments'],[Settings2,stats?.lessons??'—','Lessons'],[LayoutDashboard,courses.filter(c=>c.status==='published').length,'Published']]}/>
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-xl font-extrabold">Your courses</h2>
        <button className="btn-amber !py-2.5" onClick={()=>setForm({open:true,course:null})}><Plus className="h-4 w-4"/>New course</button></div>
      {courseTable}</div>}
    {tab==='courses'&&<div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-xl font-extrabold">My courses ({courses.length})</h2>
        <button className="btn-amber !py-2.5" onClick={()=>setForm({open:true,course:null})}><Plus className="h-4 w-4"/>New course</button></div>
      <p className="text-sm font-semibold text-ink/55">Use the gear button on a course to manage its lessons, quizzes and questions.</p>
      {courseTable}</div>}
    {tab==='students'&&<div className="space-y-5">
      <h2 className="font-display text-xl font-extrabold">Enrolled students</h2>
      <form className="flex gap-2" onSubmit={e=>{e.preventDefault();setPage(1);loadStudents()}}>
        <label className="relative flex-1"><Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink/35"/>
        <input className="input !pl-11" placeholder="Search student, email or course…" value={search} onChange={e=>setSearch(e.target.value)} aria-label="Search students"/></label>
        <button className="btn-primary">Search</button></form>
      {!students?<div className="skeleton h-64 rounded-[1.75rem]"/>:students.data.length===0?<EmptyState title="No enrollments found" text="Students who enroll in your courses will appear here."/>
      :<><div className="card overflow-x-auto"><table className="w-full min-w-[680px]">
        <thead className="border-b border-indigo-50 bg-mist"><tr><th className="th">Student</th><th className="th">Course</th><th className="th">Progress</th><th className="th">Enrolled</th></tr></thead>
        <tbody className="divide-y divide-indigo-50">{students.data.map((s:any)=><tr key={s.id}>
          <td className="td"><span className="font-bold">{s.student_name}</span><span className="block text-xs font-semibold text-ink/45">{s.student_email}</span></td>
          <td className="td">{s.course_title}</td>
          <td className="td w-44"><ProgressBar percent={s.progress_percent}/><span className="mt-1 block text-xs font-bold text-violet-deep">{s.progress_percent}% ({s.done_lessons}/{s.total_lessons})</span></td>
          <td className="td">{new Date(s.enrolled_at.replace(' ','T')+'Z').toLocaleDateString()}</td></tr>)}</tbody></table></div>
        <Pagination page={students.page} pages={students.pages} onPage={setPage}/></>}
    </div>}</>}
    {form.open&&<CourseFormModal course={form.course} categories={cats} onClose={()=>setForm({open:false})} onSaved={load}/>}
    {manageId!==null&&<ManageCourseModal courseId={manageId} onClose={()=>{setManageId(null);load()}}/>}
  </DashShell>;
}
