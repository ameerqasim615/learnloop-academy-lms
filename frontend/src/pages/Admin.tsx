import { useEffect,useState } from 'react';
import { Link } from 'react-router-dom';
import { LayoutDashboard,Users,BookOpen,ClipboardList,Search,Pencil,Trash2,Settings2,Plus,GraduationCap,Presentation,Wallet,Award } from 'lucide-react';
import { api,qs,priceLabel,levelLabel,type Course,type Category,type Paged,type User } from '../lib/api';
import { useApp } from '../context/AppContext';
import DashShell,{StatCards} from '../components/DashShell';
import { CourseFormModal,ManageCourseModal } from '../components/CourseEditor';
import { ErrorState,EmptyState,Pagination,ProgressBar } from '../components/ui';
export default function Admin(){
  const {user,toast}=useApp();
  const [tab,setTab]=useState('overview');const [stats,setStats]=useState<any>(null);const [recent,setRecent]=useState<any[]>([]);const [byCat,setByCat]=useState<any[]>([]);
  const [users,setUsers]=useState<Paged<User>|null>(null);const [courses,setCourses]=useState<Paged<Course>|null>(null);const [enrollments,setEnrollments]=useState<Paged<any>|null>(null);
  const [cats,setCats]=useState<Category[]>([]);const [search,setSearch]=useState('');const [page,setPage]=useState(1);const [roleFilter,setRoleFilter]=useState('');
  const [err,setErr]=useState('');const [form,setForm]=useState<{open:boolean;course?:Course|null}>({open:false});const [manageId,setManageId]=useState<number|null>(null);
  const [newCat,setNewCat]=useState('');
  const loadStats=()=>api<any>('/api/admin/stats').then(r=>{setStats(r.stats);setRecent(r.recent);setByCat(r.by_category)}).catch(e=>setErr(e.message));
  const loadTab=()=>{
    if(tab==='users')api<Paged<User>>(`/api/admin/users${qs({search,role:roleFilter,page,limit:10})}`).then(setUsers).catch(e=>toast(e.message,'error'));
    if(tab==='courses')api<Paged<Course>>(`/api/admin/courses${qs({search,page,limit:10})}`).then(setCourses).catch(e=>toast(e.message,'error'));
    if(tab==='enrollments')api<Paged<any>>(`/api/admin/enrollments${qs({search,page,limit:10})}`).then(setEnrollments).catch(e=>toast(e.message,'error'));
  };
  useEffect(()=>{loadStats();api<any>('/api/meta').then(m=>setCats(m.categories)).catch(()=>{})},[]);
  useEffect(loadTab,[tab,page,roleFilter]);
  const switchTab=(t:string)=>{setTab(t);setPage(1);setSearch('')};
  const act=async(fn:()=>Promise<any>)=>{try{const r=await fn();toast(r.message||'Saved.');loadTab();loadStats()}catch(e:any){toast(e.message,'error')}};
  const searchBar=(placeholder:string)=><form className="flex flex-col gap-2 sm:flex-row" onSubmit={e=>{e.preventDefault();setPage(1);loadTab()}}>
    <label className="relative flex-1"><Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink/35"/>
    <input className="input !pl-11" placeholder={placeholder} value={search} onChange={e=>setSearch(e.target.value)} aria-label="Search"/></label>
    {tab==='users'&&<select className="input sm:w-44" value={roleFilter} onChange={e=>{setRoleFilter(e.target.value);setPage(1)}} aria-label="Filter by role">
      <option value="">All roles</option><option value="admin">Admin</option><option value="instructor">Instructor</option><option value="student">Student</option></select>}
    <button className="btn-primary">Search</button></form>;
  return <DashShell title="Admin dashboard" subtitle={`Welcome, ${user?.name}. Platform overview, users, courses and enrollments.`}
    tabs={[{id:'overview',label:'Overview',icon:LayoutDashboard},{id:'users',label:'Users',icon:Users},{id:'courses',label:'All courses',icon:BookOpen},{id:'enrollments',label:'Enrollments',icon:ClipboardList}]}
    active={tab} onTab={switchTab}>
    {err?<ErrorState message={err} onRetry={loadStats}/>:<>
    {tab==='overview'&&<div className="space-y-6">
      <StatCards items={[[Users,stats?.users??'—','Total users'],[GraduationCap,stats?.students??'—','Students'],[Presentation,stats?.instructors??'—','Instructors'],[BookOpen,stats?.courses??'—','Courses']]}/>
      <StatCards items={[[ClipboardList,stats?.enrollments??'—','Enrollments'],[Award,stats?.quiz_attempts??'—','Quiz attempts'],[Settings2,stats?.lessons??'—','Lessons'],[Wallet,stats?`$${stats.demo_revenue}`:'—','Demo revenue']]}/>
      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card p-6"><h2 className="font-display text-lg font-extrabold">Courses by category</h2>
          <ul className="mt-4 space-y-3">{byCat.map(c=>{const max=Math.max(1,...byCat.map(x=>x.n));return <li key={c.name}>
            <div className="flex justify-between text-sm font-bold"><span>{c.name}</span><span>{c.n}</span></div>
            <div className="mt-1"><ProgressBar percent={Math.round((c.n/max)*100)}/></div></li>})}</ul>
          <form className="mt-6 flex gap-2" onSubmit={e=>{e.preventDefault();if(newCat.trim().length<2){toast('Category name must be 2+ characters.','error');return}
            act(()=>api('/api/admin/categories',{method:'POST',body:JSON.stringify({name:newCat})})).then(()=>{setNewCat('');api<any>('/api/meta').then(m=>setCats(m.categories))})}}>
            <input className="input" placeholder="New category name" value={newCat} onChange={e=>setNewCat(e.target.value)} aria-label="New category name"/>
            <button className="btn-primary shrink-0"><Plus className="h-4 w-4"/>Add</button></form>
        </section>
        <section className="card p-6"><h2 className="font-display text-lg font-extrabold">Recent activity</h2>
          <ul className="mt-4 space-y-2.5">{recent.map(a=><li key={a.id} className="flex items-center justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-semibold"><span className="font-bold">{a.user_name||'System'}</span> — {a.action.replace(/[._]/g,' ')}</span>
            <span className="shrink-0 text-xs font-bold text-ink/40">{new Date(a.created_at.replace(' ','T')+'Z').toLocaleDateString()}</span></li>)}
            {recent.length===0&&<li className="text-sm font-semibold text-ink/55">No activity yet.</li>}</ul></section>
      </div></div>}
    {tab==='users'&&<div className="space-y-5"><h2 className="font-display text-xl font-extrabold">Users</h2>{searchBar('Search name or email…')}
      {!users?<div className="skeleton h-64 rounded-[1.75rem]"/>:users.data.length===0?<EmptyState title="No users found" text="Try a different search."/>
      :<><div className="card overflow-x-auto"><table className="w-full min-w-[760px]">
        <thead className="border-b border-indigo-50 bg-mist"><tr><th className="th">User</th><th className="th">Role</th><th className="th">Enrollments</th><th className="th">Courses</th><th className="th">Status</th><th className="th">Actions</th></tr></thead>
        <tbody className="divide-y divide-indigo-50">{users.data.map(u=><tr key={u.id}>
          <td className="td"><span className="font-bold">{u.name}</span><span className="block text-xs font-semibold text-ink/45">{u.email}</span></td>
          <td className="td"><select className="input !w-36 !py-1.5" value={u.role} aria-label={`Role for ${u.name}`} disabled={u.id===user?.id}
            onChange={e=>act(()=>api(`/api/admin/users/${u.id}`,{method:'PATCH',body:JSON.stringify({role:e.target.value})}))}>
            <option value="admin">Admin</option><option value="instructor">Instructor</option><option value="student">Student</option></select></td>
          <td className="td">{u.enrollments}</td><td className="td">{u.courses}</td>
          <td className="td"><span className={`badge ${u.is_active?'bg-emerald-100 text-emerald-700':'bg-red-100 text-red-700'}`}>{u.is_active?'Active':'Inactive'}</span></td>
          <td className="td"><div className="flex gap-1.5">
            <button className="btn-ghost !px-3 !py-1.5 !text-xs" disabled={u.id===user?.id} onClick={()=>act(()=>api(`/api/admin/users/${u.id}`,{method:'PATCH',body:JSON.stringify({is_active:u.is_active?0:1})}))}>{u.is_active?'Deactivate':'Activate'}</button>
            <button aria-label={`Delete ${u.name}`} className="rounded-full bg-red-50 p-2 text-red-600 disabled:opacity-40" disabled={u.id===user?.id}
              onClick={()=>{if(confirm(`Delete user ${u.name}?`))act(()=>api(`/api/admin/users/${u.id}`,{method:'DELETE'}))}}><Trash2 className="h-4 w-4"/></button>
          </div></td></tr>)}</tbody></table></div>
        <Pagination page={users.page} pages={users.pages} onPage={setPage}/></>}</div>}
    {tab==='courses'&&<div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-xl font-extrabold">All courses</h2>
        <button className="btn-amber !py-2.5" onClick={()=>setForm({open:true,course:null})}><Plus className="h-4 w-4"/>New course</button></div>
      {searchBar('Search course title or instructor…')}
      {!courses?<div className="skeleton h-64 rounded-[1.75rem]"/>:courses.data.length===0?<EmptyState title="No courses found" text="Try a different search."/>
      :<><div className="card overflow-x-auto"><table className="w-full min-w-[820px]">
        <thead className="border-b border-indigo-50 bg-mist"><tr><th className="th">Course</th><th className="th">Instructor</th><th className="th">Category</th><th className="th">Level</th><th className="th">Price</th><th className="th">Students</th><th className="th">Status</th><th className="th">Actions</th></tr></thead>
        <tbody className="divide-y divide-indigo-50">{courses.data.map(c=><tr key={c.id}>
          <td className="td"><Link to={`/courses/${c.slug}`} className="font-bold hover:text-violet-deep">{c.title}</Link><span className="block text-xs font-semibold text-ink/45">{c.lessons_count} lessons{c.featured?' • featured':''}</span></td>
          <td className="td">{c.instructor_name}</td><td className="td">{c.category_name}</td><td className="td">{levelLabel(c.level)}</td>
          <td className="td font-bold">{priceLabel(c.price)}</td><td className="td">{c.students_count}</td>
          <td className="td"><span className={`badge ${c.status==='published'?'bg-emerald-100 text-emerald-700':'bg-amber-100 text-amber-700'}`}>{c.status}</span></td>
          <td className="td"><div className="flex gap-1.5">
            <button aria-label={`Manage lessons and quizzes for ${c.title}`} title="Lessons & quizzes" className="rounded-full bg-amber-100 p-2 text-amber-700" onClick={()=>setManageId(c.id)}><Settings2 className="h-4 w-4"/></button>
            <button aria-label={`Edit ${c.title}`} className="rounded-full bg-violet-soft p-2 text-violet-deep" onClick={()=>setForm({open:true,course:c})}><Pencil className="h-4 w-4"/></button>
            <button aria-label={`Delete ${c.title}`} className="rounded-full bg-red-50 p-2 text-red-600" onClick={()=>{if(confirm(`Delete "${c.title}"?`))act(()=>api(`/api/courses/${c.id}`,{method:'DELETE'}))}}><Trash2 className="h-4 w-4"/></button>
          </div></td></tr>)}</tbody></table></div>
        <Pagination page={courses.page} pages={courses.pages} onPage={setPage}/></>}</div>}
    {tab==='enrollments'&&<div className="space-y-5"><h2 className="font-display text-xl font-extrabold">Enrollments</h2>{searchBar('Search student, email or course…')}
      {!enrollments?<div className="skeleton h-64 rounded-[1.75rem]"/>:enrollments.data.length===0?<EmptyState title="No enrollments found" text="Try a different search."/>
      :<><div className="card overflow-x-auto"><table className="w-full min-w-[760px]">
        <thead className="border-b border-indigo-50 bg-mist"><tr><th className="th">Student</th><th className="th">Course</th><th className="th">Price</th><th className="th">Progress</th><th className="th">Enrolled</th><th className="th">Actions</th></tr></thead>
        <tbody className="divide-y divide-indigo-50">{enrollments.data.map((e:any)=><tr key={e.id}>
          <td className="td"><span className="font-bold">{e.student_name}</span><span className="block text-xs font-semibold text-ink/45">{e.student_email}</span></td>
          <td className="td">{e.course_title}</td><td className="td font-bold">{priceLabel(e.price)}</td>
          <td className="td w-40"><ProgressBar percent={e.progress_percent}/><span className="mt-1 block text-xs font-bold text-violet-deep">{e.progress_percent}%</span></td>
          <td className="td">{new Date(e.enrolled_at.replace(' ','T')+'Z').toLocaleDateString()}</td>
          <td className="td"><button aria-label="Remove enrollment" className="rounded-full bg-red-50 p-2 text-red-600"
            onClick={()=>{if(confirm('Remove this enrollment?'))act(()=>api(`/api/admin/enrollments/${e.id}`,{method:'DELETE'}))}}><Trash2 className="h-4 w-4"/></button></td></tr>)}</tbody></table></div>
        <Pagination page={enrollments.page} pages={enrollments.pages} onPage={setPage}/></>}</div>}
    </>}
    {form.open&&<CourseFormModal course={form.course} categories={cats} onClose={()=>setForm({open:false})} onSaved={()=>{loadTab();loadStats()}}/>}
    {manageId!==null&&<ManageCourseModal courseId={manageId} onClose={()=>{setManageId(null);loadTab()}}/>}
  </DashShell>;
}
