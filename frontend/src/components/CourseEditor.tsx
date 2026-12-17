import { useEffect,useState } from 'react';
import { Plus,Pencil,Trash2 } from 'lucide-react';
import { api,type Category,type Course } from '../lib/api';
import { useApp } from '../context/AppContext';
import { Modal } from './ui';
const emptyCourse={title:'',subtitle:'',description:'',category_id:1,level:'beginner',price:0,thumbnail_url:'',status:'published',featured:false,language:'English'};
export function CourseFormModal({course,categories,onClose,onSaved}:{course?:Course|null;categories:Category[];onClose:()=>void;onSaved:()=>void}){
  const {user,toast}=useApp();
  const [f,setF]=useState<any>(course?{...course,featured:!!course.featured}:emptyCourse);
  const [busy,setBusy]=useState(false);const [err,setErr]=useState('');
  const set=(k:string,v:any)=>setF((x:any)=>({...x,[k]:v}));
  const submit=async(e:React.FormEvent)=>{e.preventDefault();setErr('');
    if(f.title.trim().length<5){setErr('Title must be at least 5 characters.');return}
    if(+f.price<0){setErr('Price cannot be negative (0 = free).');return}
    setBusy(true);try{const r=await api<any>(course?`/api/courses/${course.id}`:'/api/courses',{method:course?'PUT':'POST',body:JSON.stringify({...f,price:+f.price,category_id:+f.category_id})});
      toast(r.message);onSaved();onClose()}catch(e:any){setErr(e.message)}finally{setBusy(false)}};
  return <Modal title={course?'Edit course':'Create course'} onClose={onClose} wide>
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><label className="label">Title *</label><input className="input" value={f.title} onChange={e=>set('title',e.target.value)} placeholder="e.g. JavaScript Essentials" maxLength={140}/></div>
      <div className="sm:col-span-2"><label className="label">Subtitle</label><input className="input" value={f.subtitle||''} onChange={e=>set('subtitle',e.target.value)} maxLength={200}/></div>
      <div className="sm:col-span-2"><label className="label">Description</label><textarea className="input" rows={4} value={f.description||''} onChange={e=>set('description',e.target.value)} maxLength={5000}/></div>
      <div><label className="label">Category *</label><select className="input" value={f.category_id} onChange={e=>set('category_id',+e.target.value)}>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
      <div><label className="label">Level</label><select className="input" value={f.level} onChange={e=>set('level',e.target.value)}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option><option value="all">All levels</option></select></div>
      <div><label className="label">Price in USD (0 = free)</label><input className="input" type="number" min={0} max={100000} value={f.price} onChange={e=>set('price',e.target.value)}/></div>
      <div><label className="label">Status</label><select className="input" value={f.status} onChange={e=>set('status',e.target.value)}><option value="published">Published</option><option value="draft">Draft</option></select></div>
      <div className="sm:col-span-2"><label className="label">Thumbnail image URL</label><input className="input" value={f.thumbnail_url||''} onChange={e=>set('thumbnail_url',e.target.value)} placeholder="https://…"/></div>
      {user?.role==='admin'&&<label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={!!f.featured} onChange={e=>set('featured',e.target.checked)}/>Featured on homepage</label>}
      {err&&<p className="rounded-2xl bg-red-50 p-3 text-sm font-semibold text-red-700 sm:col-span-2" role="alert">{err}</p>}
      <div className="flex gap-3 sm:col-span-2"><button className="btn-primary flex-1" disabled={busy}>{busy?'Saving…':course?'Save changes':'Create course'}</button><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button></div>
    </form></Modal>;
}
export function ManageCourseModal({courseId,onClose}:{courseId:number;onClose:()=>void}){
  const {toast}=useApp();
  const [course,setCourse]=useState<Course|null>(null);const [err,setErr]=useState('');
  const [lessonForm,setLessonForm]=useState<any>(null);const [quizForm,setQuizForm]=useState<any>(null);const [questionForm,setQuestionForm]=useState<any>(null);
  const load=()=>api<{data:Course}>(`/api/courses/${courseId}/manage`).then(r=>setCourse(r.data)).catch(e=>setErr(e.message));
  useEffect(()=>{load()},[courseId]);
  const act=async(fn:()=>Promise<any>)=>{try{const r=await fn();toast(r.message||'Saved.');await load()}catch(e:any){toast(e.message,'error')}};
  const del=(label:string,path:string)=>{if(confirm(`Delete this ${label}? This cannot be undone.`))act(()=>api(path,{method:'DELETE'}))};
  return <Modal title={course?`Manage: ${course.title}`:'Manage course'} onClose={onClose} wide>
    {err&&<p className="rounded-2xl bg-red-50 p-3 text-sm font-semibold text-red-700">{err}</p>}
    {!course&&!err&&<div className="skeleton h-48 rounded-3xl"/>}
    {course&&<div className="space-y-8">
      <section>
        <div className="flex items-center justify-between gap-3"><h4 className="font-display font-extrabold">Lessons ({course.lessons?.length||0})</h4>
          <button className="btn-primary !px-4 !py-2" onClick={()=>setLessonForm({title:'',content:'',duration_minutes:10,video_url:'',is_preview:false})}><Plus className="h-4 w-4"/>Add lesson</button></div>
        <ul className="mt-3 divide-y divide-indigo-50 rounded-3xl border border-indigo-100">
          {(course.lessons||[]).map((l,i)=><li key={l.id} className="flex items-center gap-2 px-4 py-3">
            <span className="min-w-0 flex-1 truncate text-sm font-bold">{i+1}. {l.title} <span className="font-semibold text-ink/45">• {l.duration_minutes} min</span></span>
            <button aria-label={`Edit lesson ${l.title}`} className="rounded-full bg-violet-soft p-2 text-violet-deep" onClick={()=>setLessonForm({...l,is_preview:!!l.is_preview})}><Pencil className="h-4 w-4"/></button>
            <button aria-label={`Delete lesson ${l.title}`} className="rounded-full bg-red-50 p-2 text-red-600" onClick={()=>del('lesson',`/api/lessons/${l.id}`)}><Trash2 className="h-4 w-4"/></button></li>)}
          {(course.lessons||[]).length===0&&<li className="px-4 py-3 text-sm font-semibold text-ink/55">No lessons yet.</li>}
        </ul>
        {lessonForm&&<form className="mt-3 space-y-3 rounded-3xl bg-mist p-4" onSubmit={e=>{e.preventDefault();
          if(lessonForm.title.trim().length<3){toast('Lesson title must be 3+ characters.','error');return}
          act(()=>api(lessonForm.id?`/api/lessons/${lessonForm.id}`:`/api/courses/${courseId}/lessons`,{method:lessonForm.id?'PUT':'POST',body:JSON.stringify({...lessonForm,duration_minutes:+lessonForm.duration_minutes})})).then(()=>setLessonForm(null))}}>
          <p className="font-display font-bold">{lessonForm.id?'Edit lesson':'New lesson'}</p>
          <input className="input" placeholder="Lesson title *" value={lessonForm.title} onChange={e=>setLessonForm({...lessonForm,title:e.target.value})} maxLength={160}/>
          <textarea className="input" rows={3} placeholder="Lesson notes / content" value={lessonForm.content||''} onChange={e=>setLessonForm({...lessonForm,content:e.target.value})}/>
          <div className="grid gap-3 sm:grid-cols-2">
            <label><span className="label">Duration (minutes)</span><input className="input" type="number" min={1} max={600} value={lessonForm.duration_minutes} onChange={e=>setLessonForm({...lessonForm,duration_minutes:e.target.value})}/></label>
            <label><span className="label">Video URL (optional, demo)</span><input className="input" placeholder="https://youtube.com/…" value={lessonForm.video_url||''} onChange={e=>setLessonForm({...lessonForm,video_url:e.target.value})}/></label>
          </div>
          <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={!!lessonForm.is_preview} onChange={e=>setLessonForm({...lessonForm,is_preview:e.target.checked})}/>Free preview lesson</label>
          <div className="flex gap-2"><button className="btn-primary !py-2">Save lesson</button><button type="button" className="btn-ghost !py-2" onClick={()=>setLessonForm(null)}>Cancel</button></div>
        </form>}
      </section>
      <section>
        <div className="flex items-center justify-between gap-3"><h4 className="font-display font-extrabold">Quizzes ({course.quizzes?.length||0})</h4>
          <button className="btn-primary !px-4 !py-2" onClick={()=>setQuizForm({title:'',description:'',pass_percent:60})}><Plus className="h-4 w-4"/>Add quiz</button></div>
        {quizForm&&<form className="mt-3 space-y-3 rounded-3xl bg-mist p-4" onSubmit={e=>{e.preventDefault();
          if(quizForm.title.trim().length<3){toast('Quiz title must be 3+ characters.','error');return}
          act(()=>api(quizForm.id?`/api/quizzes/${quizForm.id}`:`/api/courses/${courseId}/quizzes`,{method:quizForm.id?'PUT':'POST',body:JSON.stringify({...quizForm,pass_percent:+quizForm.pass_percent})})).then(()=>setQuizForm(null))}}>
          <p className="font-display font-bold">{quizForm.id?'Edit quiz':'New quiz'}</p>
          <input className="input" placeholder="Quiz title *" value={quizForm.title} onChange={e=>setQuizForm({...quizForm,title:e.target.value})} maxLength={140}/>
          <input className="input" placeholder="Description" value={quizForm.description||''} onChange={e=>setQuizForm({...quizForm,description:e.target.value})}/>
          <label className="block"><span className="label">Pass percent</span><input className="input" type="number" min={1} max={100} value={quizForm.pass_percent} onChange={e=>setQuizForm({...quizForm,pass_percent:e.target.value})}/></label>
          <div className="flex gap-2"><button className="btn-primary !py-2">Save quiz</button><button type="button" className="btn-ghost !py-2" onClick={()=>setQuizForm(null)}>Cancel</button></div>
        </form>}
        <div className="mt-3 space-y-4">
          {(course.quizzes||[]).map(q=><div key={q.id} className="rounded-3xl border border-indigo-100 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <p className="min-w-0 flex-1 truncate font-display font-bold">{q.title} <span className="text-xs font-semibold text-ink/45">pass {q.pass_percent}% • {q.questions?.length||0} questions</span></p>
              <button className="btn-ghost !px-3 !py-1.5 !text-xs" onClick={()=>setQuestionForm({quiz_id:q.id,question:'',options:['','','',''],correct_index:0})}><Plus className="h-3.5 w-3.5"/>Question</button>
              <button aria-label={`Edit quiz ${q.title}`} className="rounded-full bg-violet-soft p-2 text-violet-deep" onClick={()=>setQuizForm({...q})}><Pencil className="h-4 w-4"/></button>
              <button aria-label={`Delete quiz ${q.title}`} className="rounded-full bg-red-50 p-2 text-red-600" onClick={()=>del('quiz',`/api/quizzes/${q.id}`)}><Trash2 className="h-4 w-4"/></button>
            </div>
            <ul className="mt-2 divide-y divide-indigo-50">
              {(q.questions||[]).map((qq:any,i:number)=><li key={qq.id} className="flex items-center gap-2 py-2">
                <span className="min-w-0 flex-1 truncate text-sm font-semibold">Q{i+1}. {qq.question} <span className="text-ink/45">({qq.options.length} options)</span></span>
                <button aria-label="Edit question" className="rounded-full bg-violet-soft p-1.5 text-violet-deep" onClick={()=>setQuestionForm({id:qq.id,quiz_id:q.id,question:qq.question,options:[...qq.options],correct_index:qq.correct_index})}><Pencil className="h-3.5 w-3.5"/></button>
                <button aria-label="Delete question" className="rounded-full bg-red-50 p-1.5 text-red-600" onClick={()=>del('question',`/api/questions/${qq.id}`)}><Trash2 className="h-3.5 w-3.5"/></button></li>)}
            </ul>
            {questionForm&&questionForm.quiz_id===q.id&&<form className="mt-3 space-y-3 rounded-3xl bg-mist p-4" onSubmit={e=>{e.preventDefault();
              const opts=questionForm.options.map((o:string)=>o.trim()).filter(Boolean);
              if(questionForm.question.trim().length<3||opts.length<2){toast('Add a question and at least 2 options.','error');return}
              act(()=>api(questionForm.id?`/api/questions/${questionForm.id}`:`/api/quizzes/${q.id}/questions`,{method:questionForm.id?'PUT':'POST',body:JSON.stringify({question:questionForm.question,options:opts,correct_index:Math.min(+questionForm.correct_index,opts.length-1)})})).then(()=>setQuestionForm(null))}}>
              <p className="font-display font-bold">{questionForm.id?'Edit question':'New question'}</p>
              <input className="input" placeholder="Question *" value={questionForm.question} onChange={e=>setQuestionForm({...questionForm,question:e.target.value})} maxLength={500}/>
              {questionForm.options.map((o:string,i:number)=><label key={i} className="flex items-center gap-2">
                <input type="radio" name="correct" className="h-4 w-4 shrink-0 accent-emerald-600" checked={+questionForm.correct_index===i} onChange={()=>setQuestionForm({...questionForm,correct_index:i})} aria-label={`Option ${i+1} is correct`}/>
                <input className="input" placeholder={`Option ${i+1}${i<2?' *':''}`} value={o} onChange={e=>setQuestionForm({...questionForm,options:questionForm.options.map((x:string,j:number)=>j===i?e.target.value:x)})}/></label>)}
              <p className="text-xs font-semibold text-ink/50">Select the radio button beside the correct option.</p>
              <div className="flex gap-2"><button className="btn-primary !py-2">Save question</button><button type="button" className="btn-ghost !py-2" onClick={()=>setQuestionForm(null)}>Cancel</button></div>
            </form>}
          </div>)}
          {(course.quizzes||[]).length===0&&<p className="text-sm font-semibold text-ink/55">No quizzes yet.</p>}
        </div>
      </section>
    </div>}
  </Modal>;
}
