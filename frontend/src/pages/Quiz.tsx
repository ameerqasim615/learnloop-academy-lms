import { useEffect,useState } from 'react';
import { Link,useParams } from 'react-router-dom';
import { ClipboardCheck,CheckCircle2,XCircle,Trophy,RotateCcw } from 'lucide-react';
import { api,type Quiz as QuizT } from '../lib/api';
import { useApp } from '../context/AppContext';
import { ErrorState } from '../components/ui';
interface Result{score:number;total:number;percent:number;passed:boolean;pass_percent:number;message:string;review:any[]}
export default function Quiz(){
  const {id}=useParams();const {toast}=useApp();
  const [quiz,setQuiz]=useState<QuizT&{course_title?:string;course_id:number}|null>(null);
  const [answers,setAnswers]=useState<(number|null)[]>([]);const [result,setResult]=useState<Result|null>(null);
  const [err,setErr]=useState('');const [busy,setBusy]=useState(false);
  useEffect(()=>{api<{data:any}>(`/api/quizzes/${id}`).then(r=>{setQuiz(r.data);setAnswers(new Array(r.data.questions.length).fill(null))}).catch(e=>setErr(e.message))},[id]);
  if(err)return <div className="mx-auto max-w-3xl px-4 py-14"><ErrorState message={err}/></div>;
  if(!quiz)return <div className="mx-auto max-w-3xl px-4 py-10"><div className="skeleton h-80 rounded-[2rem]"/></div>;
  const submit=async(e:React.FormEvent)=>{e.preventDefault();
    if(answers.some(a=>a===null)){toast('Please answer every question before submitting.','error');return}
    setBusy(true);try{const r=await api<Result>(`/api/quizzes/${id}/attempt`,{method:'POST',body:JSON.stringify({answers})});
      setResult(r);toast(r.message,r.passed?'success':'error');window.scrollTo({top:0,behavior:'smooth'})}
    catch(e:any){toast(e.message,'error')}finally{setBusy(false)}};
  return <div className="mx-auto max-w-3xl px-4 py-10">
    <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-600">{quiz.course_title}</p>
    <h1 className="font-display mt-1 flex items-center gap-3 text-3xl font-extrabold"><ClipboardCheck className="h-8 w-8 shrink-0 text-violet-deep"/>{quiz.title}</h1>
    <p className="mt-2 text-ink/60">{quiz.description} Pass mark: {quiz.pass_percent}%. Your attempt is saved to your dashboard.</p>
    {result&&<section className={`card mt-7 p-7 text-center ${result.passed?'!border-emerald-200 bg-emerald-50/60':'!border-red-200 bg-red-50/60'}`} aria-live="polite">
      <Trophy className={`mx-auto h-12 w-12 ${result.passed?'text-amber-500':'text-ink/30'}`}/>
      <h2 className="font-display mt-2 text-2xl font-extrabold">{result.passed?'You passed! 🎉':'Not quite yet'}</h2>
      <p className="font-display mt-1 text-4xl font-extrabold text-violet-deep">{result.percent}%</p>
      <p className="mt-1 text-sm font-semibold text-ink/60">{result.score} of {result.total} correct • pass mark {result.pass_percent}%</p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <button className="btn-ghost" onClick={()=>{setResult(null);setAnswers(new Array(quiz.questions!.length).fill(null))}}><RotateCcw className="h-4 w-4"/>Retake quiz</button>
        <Link to={`/learn/${quiz.course_id}`} className="btn-primary">Back to course</Link>
        <Link to="/dashboard" className="btn-amber">View results history</Link>
      </div></section>}
    <form onSubmit={submit} className="mt-7 space-y-5">
      {(quiz.questions||[]).map((q,qi)=>{const rev=result?.review[qi];return <fieldset key={q.id} className="card p-6">
        <legend className="sr-only">Question {qi+1}</legend>
        <p className="font-display font-bold"><span className="mr-2 rounded-full bg-violet-soft px-2.5 py-0.5 text-xs font-extrabold text-violet-deep">Q{qi+1}</span>{q.question}</p>
        <div className="mt-4 space-y-2">{q.options.map((opt,oi)=>{
          const chosen=answers[qi]===oi;const isCorrect=rev&&rev.correct_index===oi;const isWrong=rev&&chosen&&!rev.correct;
          return <label key={oi} className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 py-3 text-sm font-semibold transition ${isCorrect?'border-emerald-400 bg-emerald-50':isWrong?'border-red-400 bg-red-50':chosen?'border-violet-deep bg-violet-soft':'border-indigo-100 hover:border-indigo-300'}`}>
            <input type="radio" name={`q-${q.id}`} className="h-4 w-4 accent-indigo-600" checked={chosen} disabled={!!result}
              onChange={()=>setAnswers(a=>a.map((v,i)=>i===qi?oi:v))}/>
            <span className="flex-1">{opt}</span>
            {isCorrect&&<CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500"/>}{isWrong&&<XCircle className="h-5 w-5 shrink-0 text-red-500"/>}
          </label>})}</div>
        {rev&&<p className={`mt-3 text-sm font-bold ${rev.correct?'text-emerald-600':'text-red-600'}`}>{rev.correct?'Correct!':'Not correct — the highlighted answer is right.'}</p>}
      </fieldset>})}
      {!result&&<button className="btn-amber w-full !py-3.5" disabled={busy}>{busy?'Scoring…':'Submit answers'}</button>}
    </form>
  </div>;
}
