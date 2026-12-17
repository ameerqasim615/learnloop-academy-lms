import { Link } from 'react-router-dom';
import { PlayCircle, Users, Clock, BarChart3, CheckCircle2 } from 'lucide-react';
import { priceLabel, durationLabel, levelLabel, type Course } from '../lib/api';
import { Stars, ProgressBar } from './ui';
export default function CourseCard({course}:{course:Course}){
  return <article className="card group flex flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-2xl">
    <Link to={`/courses/${course.slug}`} className="relative block overflow-hidden bg-gradient-to-br from-violet-deep to-fuchsia-500">
      {course.thumbnail_url&&<img src={course.thumbnail_url} alt={course.title} loading="lazy" className="h-44 w-full object-cover transition duration-500 group-hover:scale-105" onError={(e)=>{(e.target as HTMLImageElement).style.opacity='0'}}/>}
      <span className="badge absolute left-3 top-3 bg-white/95 text-violet-deep">{course.category_name}</span>
      {course.featured&&<span className="badge absolute right-3 top-3 bg-amber-pop text-ink">Popular</span>}
      {course.enrolled&&<span className="badge absolute bottom-3 left-3 bg-emerald-500 text-white"><CheckCircle2 className="h-3.5 w-3.5"/>Enrolled</span>}
    </Link>
    <div className="flex flex-1 flex-col p-5">
      <div className="flex items-center gap-2 text-xs font-bold text-ink/50"><BarChart3 className="h-3.5 w-3.5"/>{levelLabel(course.level)}<span>•</span><Clock className="h-3.5 w-3.5"/>{durationLabel(course.duration_minutes)}<span>•</span><PlayCircle className="h-3.5 w-3.5"/>{course.lessons_count??0} lessons</div>
      <Link to={`/courses/${course.slug}`}><h3 className="font-display mt-2 text-lg font-bold leading-snug hover:text-violet-deep">{course.title}</h3></Link>
      <p className="mt-1 line-clamp-2 text-sm text-ink/60">{course.subtitle}</p>
      <p className="mt-2 text-xs font-semibold text-ink/50">by {course.instructor_name}</p>
      <div className="mt-3 flex items-center gap-2"><Stars value={course.rating||0}/><span className="text-xs font-bold">{(course.rating||0).toFixed(1)} ({course.reviews_count||0})</span><span className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-ink/50"><Users className="h-3.5 w-3.5"/>{course.students_count||0}</span></div>
      {course.progress_percent!==undefined&&<div className="mt-3"><ProgressBar percent={course.progress_percent}/><p className="mt-1 text-xs font-bold text-violet-deep">{course.progress_percent}% complete</p></div>}
      <div className="mt-auto flex items-center justify-between pt-4">
        <span className={`font-display text-xl font-extrabold ${course.price===0?'text-emerald-600':'text-ink'}`}>{priceLabel(course.price)}</span>
        <Link to={course.enrolled?`/learn/${course.id}`:`/courses/${course.slug}`} className="btn-primary !px-4 !py-2">{course.enrolled?'Continue':'View course'}</Link>
      </div>
    </div></article>;
}
