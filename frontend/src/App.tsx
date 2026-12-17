import { Routes,Route,Navigate,useLocation,Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import Layout from './components/layout';
import Home from './pages/Home';
import Courses from './pages/Courses';
import CourseDetail from './pages/CourseDetail';
import { Instructors,InstructorDetail } from './pages/Instructors';
import { Login,Register } from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Learn from './pages/Learn';
import Quiz from './pages/Quiz';
import Certificate from './pages/Certificate';
import Instructor from './pages/Instructor';
import Admin from './pages/Admin';
import { useApp } from './context/AppContext';
import type { Role } from './lib/api';
function Guard({roles,children}:{roles?:Role[];children:ReactNode}){
  const {user,authLoading}=useApp();const loc=useLocation();
  if(authLoading)return <div className="mx-auto max-w-4xl px-4 py-16"><div className="skeleton h-64 rounded-[2rem]"/></div>;
  if(!user)return <Navigate to="/login" replace state={{from:loc.pathname}}/>;
  if(roles&&!roles.includes(user.role))return <div className="mx-auto max-w-lg px-4 py-16 text-center">
    <h1 className="font-display text-3xl font-extrabold">Access restricted</h1>
    <p className="mt-2 text-ink/60">Your {user.role} account cannot open this page.</p>
    <Link to={user.role==='admin'?'/admin':user.role==='instructor'?'/instructor':'/dashboard'} className="btn-primary mt-6">Go to my dashboard</Link></div>;
  return <>{children}</>;
}
function NotFound(){return <div className="mx-auto max-w-lg px-4 py-20 text-center">
  <p className="font-display text-6xl font-extrabold text-violet-deep">404</p>
  <h1 className="font-display mt-2 text-2xl font-extrabold">Page not found</h1>
  <p className="mt-2 text-ink/60">This lesson does not exist — but plenty of real ones do.</p>
  <Link to="/courses" className="btn-amber mt-6">Browse courses</Link></div>}
export default function App(){
  return <Routes><Route element={<Layout/>}>
    <Route path="/" element={<Home/>}/>
    <Route path="/courses" element={<Courses/>}/>
    <Route path="/courses/:slug" element={<CourseDetail/>}/>
    <Route path="/instructors" element={<Instructors/>}/>
    <Route path="/instructors/:id" element={<InstructorDetail/>}/>
    <Route path="/login" element={<Login/>}/>
    <Route path="/register" element={<Register/>}/>
    <Route path="/dashboard" element={<Guard><Dashboard/></Guard>}/>
    <Route path="/learn/:courseId" element={<Guard><Learn/></Guard>}/>
    <Route path="/quiz/:id" element={<Guard><Quiz/></Guard>}/>
    <Route path="/certificate/:courseId" element={<Guard><Certificate/></Guard>}/>
    <Route path="/instructor" element={<Guard roles={['instructor','admin']}><Instructor/></Guard>}/>
    <Route path="/admin" element={<Guard roles={['admin']}><Admin/></Guard>}/>
    <Route path="*" element={<NotFound/>}/>
  </Route></Routes>;
}
