import { useEffect,useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search,SlidersHorizontal } from 'lucide-react';
import { api,qs,type Course,type Category,type Paged } from '../lib/api';
import CourseCard from '../components/CourseCard';
import { SkeletonCards,ErrorState,EmptyState,Pagination } from '../components/ui';
export default function Courses(){
  const [params,setParams]=useSearchParams();
  const [data,setData]=useState<Paged<Course>|null>(null);const [cats,setCats]=useState<Category[]>([]);
  const [err,setErr]=useState('');const [loading,setLoading]=useState(true);
  const search=params.get('search')||'';const category=params.get('category')||'';const level=params.get('level')||'';
  const price=params.get('price')||'';const sort=params.get('sort')||'popular';const page=+(params.get('page')||'1');
  const [searchInput,setSearchInput]=useState(search);
  useEffect(()=>setSearchInput(search),[search]);
  useEffect(()=>{api<any>('/api/meta').then(m=>setCats(m.categories)).catch(()=>{})},[]);
  const load=()=>{setLoading(true);setErr('');
    api<Paged<Course>>(`/api/courses${qs({search,category,level,price,sort,page,limit:9})}`)
      .then(setData).catch(e=>setErr(e.message)).finally(()=>setLoading(false))};
  useEffect(load,[search,category,level,price,sort,page]);
  const set=(k:string,v:string)=>{const p=new URLSearchParams(params);if(v)p.set(k,v);else p.delete(k);if(k!=='page')p.delete('page');setParams(p)};
  return <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
    <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-600">Course catalogue</p>
    <h1 className="font-display mt-1 text-4xl font-extrabold">Find your next course</h1>
    <p className="mt-2 max-w-2xl text-ink/60">Search, filter by category, level and price, and sort by popularity, rating or price. Filters live in the URL, so you can share your view.</p>
    <div className="card mt-7 p-4">
      <form className="flex flex-col gap-3 md:flex-row" onSubmit={e=>{e.preventDefault();set('search',searchInput.trim())}}>
        <label className="relative flex-1"><Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink/35"/>
          <input value={searchInput} onChange={e=>setSearchInput(e.target.value)} placeholder="Search by title or topic…" aria-label="Search courses" className="input !pl-11"/></label>
        <button className="btn-primary">Search</button>
      </form>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label><span className="label"><SlidersHorizontal className="mr-1 inline h-3.5 w-3.5"/>Category</span>
          <select className="input" value={category} onChange={e=>set('category',e.target.value)}><option value="">All categories</option>{cats.map(c=><option key={c.id} value={c.slug}>{c.name} ({c.courses_count})</option>)}</select></label>
        <label><span className="label">Level</span><select className="input" value={level} onChange={e=>set('level',e.target.value)}>
          <option value="">All levels</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option><option value="all">All-levels courses</option></select></label>
        <label><span className="label">Price</span><select className="input" value={price} onChange={e=>set('price',e.target.value)}>
          <option value="">Free & paid</option><option value="free">Free only</option><option value="paid">Paid only</option></select></label>
        <label><span className="label">Sort by</span><select className="input" value={sort} onChange={e=>set('sort',e.target.value)}>
          <option value="popular">Most popular</option><option value="rating">Highest rated</option><option value="newest">Newest</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option><option value="title">Title A–Z</option></select></label>
      </div>
      {(search||category||level||price)&&<button className="mt-3 text-sm font-bold text-violet-deep hover:underline" onClick={()=>setParams(new URLSearchParams())}>Clear all filters ✕</button>}
    </div>
    <p className="mt-6 text-sm font-bold text-ink/55" aria-live="polite">{loading?'Loading courses…':data?`${data.total} course${data.total!==1?'s':''} found`:''}</p>
    <div className="mt-4">
      {loading?<SkeletonCards/>:err?<ErrorState message={err} onRetry={load}/>
      :data&&data.data.length===0?<EmptyState title="No courses match" text="Try a different search term or clear the filters." action={<button className="btn-primary" onClick={()=>setParams(new URLSearchParams())}>Clear filters</button>}/>
      :<div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{data?.data.map(c=><CourseCard key={c.id} course={c}/>)}</div>}
    </div>
    {data&&<Pagination page={data.page} pages={data.pages} onPage={p=>set('page',String(p))}/>}
  </div>;
}
