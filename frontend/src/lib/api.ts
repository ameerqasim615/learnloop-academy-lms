export type Role = 'admin' | 'instructor' | 'student';
export interface User { id:number; name:string; email:string; role:Role; headline?:string; bio?:string; avatar_url?:string|null; is_active?:number; created_at?:string; enrollments?:number; courses?:number }
export interface Category { id:number; name:string; slug:string; icon:string; description:string; courses_count?:number }
export interface Lesson { id:number; course_id?:number; title:string; content?:string; video_url?:string; duration_minutes:number; sort_order?:number; is_preview?:boolean|number; completed?:boolean }
export interface Quiz { id:number; course_id?:number; title:string; description:string; pass_percent:number; questions_count?:number; best_percent?:number|null; questions?:Question[] }
export interface Question { id:number; question:string; options:string[]; correct_index?:number }
export interface Review { id:number; rating:number; comment:string; created_at?:string; student_name:string; avatar_url?:string }
export interface Course {
  id:number; slug:string; title:string; subtitle:string; description:string; category_id:number; category_name?:string; category_slug?:string;
  instructor_id:number; instructor_name?:string; instructor_headline?:string; instructor_avatar?:string; level:string; price:number;
  thumbnail_url:string; status:string; featured:boolean; language?:string; lessons_count?:number; duration_minutes?:number;
  students_count?:number; rating?:number; reviews_count?:number; enrolled?:boolean; progress_percent?:number;
  completed_lessons?:number; total_lessons?:number; lessons?:Lesson[]; reviews?:Review[]; quizzes?:Quiz[]; similar?:Course[];
  instructor?:{id:number;name:string;headline:string;bio:string;avatar_url?:string}; created_at?:string;
}
export interface Instructor { id:number; name:string; headline:string; bio:string; avatar_url?:string; courses_count?:number; students_count?:number; rating?:number; courses?:Course[] }
export interface Attempt { id:number; quiz_id:number; course_id:number; score:number; total:number; percent:number; passed:boolean; created_at:string; quiz_title?:string; course_title?:string; course_slug?:string }
export interface Paged<T> { data:T[]; page:number; limit:number; total:number; pages:number }
const BASE = (import.meta.env.VITE_API_URL as string|undefined) || '';
export const getToken = () => localStorage.getItem('learnloop_token');
export const setToken = (t:string|null) => t ? localStorage.setItem('learnloop_token',t) : localStorage.removeItem('learnloop_token');
export class ApiError extends Error { status:number; constructor(m:string,s:number){super(m);this.status=s} }
export async function api<T>(path:string, options:RequestInit={}):Promise<T>{
  const token=getToken(); let res:Response;
  try{ res=await fetch(`${BASE}${path}`,{...options,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{}),...(options.headers||{})}}); }
  catch{ throw new ApiError('Cannot reach the server. Is the API running on port 8787?',0); }
  const data=await res.json().catch(()=>({}));
  if(!res.ok) throw new ApiError((data as any).error||`Request failed (${res.status})`,res.status);
  return data as T;
}
export const qs=(p:Record<string,string|number|undefined>)=>{const u=new URLSearchParams();Object.entries(p).forEach(([k,v])=>{if(v!==undefined&&v!=='')u.set(k,String(v))});const s=u.toString();return s?`?${s}`:''};
export const priceLabel=(p:number)=>p===0?'Free':`$${p}`;
export const durationLabel=(mins?:number)=>{if(!mins)return '—';const h=Math.floor(mins/60),m=mins%60;return h?`${h}h ${m?m+'m':''}`.trim():`${m}m`};
export const levelLabel=(l:string)=>({beginner:'Beginner',intermediate:'Intermediate',advanced:'Advanced',all:'All levels'} as any)[l]||l;
