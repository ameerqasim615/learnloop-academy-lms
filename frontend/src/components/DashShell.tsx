import type { ReactNode } from 'react';
import { Menu,X } from 'lucide-react';
import { useState } from 'react';
export interface Tab{id:string;label:string;icon:any}
export default function DashShell({title,subtitle,tabs,active,onTab,children}:{title:string;subtitle:string;tabs:Tab[];active:string;onTab:(id:string)=>void;children:ReactNode}){
  const [open,setOpen]=useState(false);
  const nav=<nav className="space-y-1" aria-label="Dashboard">{tabs.map(t=>{const Icon=t.icon;return <button key={t.id} onClick={()=>{onTab(t.id);setOpen(false)}}
    aria-current={active===t.id?'page':undefined}
    className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-bold transition ${active===t.id?'bg-violet-deep text-white shadow-lg shadow-indigo-600/25':'text-ink/65 hover:bg-violet-soft hover:text-violet-deep'}`}>
    <Icon className="h-5 w-5 shrink-0"/>{t.label}</button>})}</nav>;
  return <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
    <div className="flex items-start justify-between gap-3"><div><h1 className="font-display text-3xl font-extrabold">{title}</h1><p className="mt-1 text-sm font-semibold text-ink/55">{subtitle}</p></div>
    <button className="rounded-full bg-violet-soft p-2.5 text-violet-deep lg:hidden" aria-label="Toggle dashboard menu" onClick={()=>setOpen(!open)}>{open?<X className="h-5 w-5"/>:<Menu className="h-5 w-5"/>}</button></div>
    {open&&<div className="card mt-4 p-3 lg:hidden">{nav}</div>}
    <div className="mt-6 grid gap-6 lg:grid-cols-[240px_1fr]">
      <aside className="hidden lg:block"><div className="card sticky top-24 p-3">{nav}</div></aside>
      <section className="min-w-0">{children}</section>
    </div></div>;
}
export const StatCards=({items}:{items:[any,string|number,string][]})=><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
  {items.map(([Icon,v,l])=><div key={l} className="card flex items-center gap-4 p-5"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-soft text-violet-deep"><Icon className="h-6 w-6"/></span>
  <span className="min-w-0"><span className="font-display block truncate text-2xl font-extrabold">{v}</span><span className="text-xs font-extrabold uppercase tracking-wider text-ink/50">{l}</span></span></div>)}</div>;
