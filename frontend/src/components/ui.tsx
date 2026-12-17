import { Star, AlertTriangle, Inbox } from 'lucide-react';
import type { ReactNode } from 'react';
export const Stars=({value,size=16}:{value:number;size?:number})=><span className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>{[1,2,3,4,5].map(i=><Star key={i} style={{width:size,height:size}} className={i<=Math.round(value)?'fill-amber-pop text-amber-pop':'text-indigo-200'}/>)}</span>;
export const ProgressBar=({percent}:{percent:number})=><div className="h-2.5 w-full overflow-hidden rounded-full bg-indigo-100" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-gradient-to-r from-violet-deep to-amber-pop transition-all" style={{width:`${Math.min(100,Math.max(0,percent))}%`}}/></div>;
export const SkeletonCards=({n=6}:{n?:number})=><div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{Array.from({length:n}).map((_,i)=><div key={i} className="card overflow-hidden"><div className="skeleton h-44"/><div className="space-y-3 p-5"><div className="skeleton h-4 w-1/3 rounded"/><div className="skeleton h-5 w-4/5 rounded"/><div className="skeleton h-4 w-2/3 rounded"/></div></div>)}</div>;
export const ErrorState=({message,onRetry}:{message:string;onRetry?:()=>void})=><div className="card mx-auto max-w-lg p-8 text-center"><AlertTriangle className="mx-auto h-10 w-10 text-amber-pop"/><h3 className="font-display mt-3 text-lg font-bold">Something went wrong</h3><p className="mt-1 text-sm text-ink/60">{message}</p>{onRetry&&<button className="btn-primary mt-5" onClick={onRetry}>Try again</button>}</div>;
export const EmptyState=({title,text,action}:{title:string;text:string;action?:ReactNode})=><div className="card mx-auto max-w-lg p-8 text-center"><Inbox className="mx-auto h-10 w-10 text-indigo-300"/><h3 className="font-display mt-3 text-lg font-bold">{title}</h3><p className="mt-1 text-sm text-ink/60">{text}</p>{action&&<div className="mt-5">{action}</div>}</div>;
export const Avatar=({name,src,size=40}:{name?:string;src?:string|null;size?:number})=>src
  ?<img src={src} alt={name||'Avatar'} style={{width:size,height:size}} className="shrink-0 rounded-full object-cover ring-2 ring-indigo-100" loading="lazy" onError={(e)=>{(e.target as HTMLImageElement).style.display='none'}}/>
  :<span style={{width:size,height:size}} className="flex shrink-0 items-center justify-center rounded-full bg-violet-soft font-display font-bold text-violet-deep">{(name||'?').slice(0,1)}</span>;
export const Modal=({title,onClose,children,wide}:{title:string;onClose:()=>void;children:ReactNode;wide?:boolean})=>
  <div className="fixed inset-0 z-[90] flex items-end justify-center bg-ink/60 p-0 backdrop-blur-sm sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
    <div className={`max-h-[92vh] w-full overflow-y-auto rounded-t-[1.75rem] bg-white p-6 shadow-2xl sm:rounded-[1.75rem] ${wide?'max-w-3xl':'max-w-lg'}`}>
      <div className="mb-4 flex items-center justify-between gap-4"><h3 className="font-display text-lg font-bold">{title}</h3>
      <button onClick={onClose} aria-label="Close" className="rounded-full bg-violet-soft px-3 py-1 text-sm font-bold text-violet-deep">✕</button></div>{children}</div></div>;
export const Pagination=({page,pages,onPage}:{page:number;pages:number;onPage:(p:number)=>void})=>pages<=1?null:
  <nav className="mt-8 flex flex-wrap items-center justify-center gap-2" aria-label="Pagination">
    <button className="btn-ghost !px-4 !py-2" disabled={page<=1} onClick={()=>onPage(page-1)}>← Prev</button>
    {Array.from({length:pages}).map((_,i)=><button key={i} onClick={()=>onPage(i+1)} aria-current={page===i+1?'page':undefined} className={`h-10 w-10 rounded-full text-sm font-bold ${page===i+1?'bg-violet-deep text-white':'bg-white text-ink ring-2 ring-indigo-100'}`}>{i+1}</button>)}
    <button className="btn-ghost !px-4 !py-2" disabled={page>=pages} onClick={()=>onPage(page+1)}>Next →</button></nav>;
