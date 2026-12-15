import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity, ArrowUpRight, BookOpen, Check, CheckCircle2, Clock3,
  LayoutDashboard, LogOut, Pencil, Play, PlayCircle, Plus, RefreshCw,
  Search, ShieldCheck, Trash2, Users, Video, X, LockKeyhole
} from 'lucide-react';
import { supabase } from '../lib/supabase';

type AdminTab = 'overview' | 'students' | 'videos' | 'courses';
type Course = {
  id: number;
  title?: string;
  sub?: string;
  duration?: string;
  description?: string;
  video_id?: string | null;
  pdf_url?: string | null;\n  resource_type?: string | null;\n  resource_url?: string | null;
  topics?: string[] | string | null;
};
type Student = {
  id: string;
  full_name?: string;
  whatsapp_number?: string;
  email?: string;
};
type Enrollment = { student_id: string; course_id: number };

const getVideoSource = (value?: string | null) => {
  if (!value) return null;
  const raw = value.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.hostname.includes('youtube.com') || url.hostname === 'youtu.be') {
      const id = url.hostname === 'youtu.be' ? url.pathname.slice(1) : url.searchParams.get('v') || url.pathname.split('/').filter(Boolean).pop();
      return id ? { type: 'embed' as const, url: `https://www.youtube-nocookie.com/embed/${id}` } : null;
    }
    if (url.hostname.includes('vimeo.com')) {
      const id = url.pathname.split('/').filter(Boolean).pop();
      return id ? { type: 'embed' as const, url: `https://player.vimeo.com/video/${id}` } : null;
    }
    return { type: 'file' as const, url: raw };
  } catch {
    // The existing course editor accepts video IDs as well as full URLs.
    return { type: 'embed' as const, url: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(raw)}` };
  }
};

const initials = (name?: string) =>
  (name || 'Student').trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase() || '').join('');

export default function AdminControlPanel({
  onViewStudentSite,
  onLogout
}: {
  onViewStudentSite: () => void;
  onLogout: () => void;
}) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [students, setStudents] = useState<Student[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedVideo, setSelectedVideo] = useState<Course | null>(null);
  const [isEditingCourse, setIsEditingCourse] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    title: '', sub: '', duration: '', description: '', video_id: '', pdf_url: '', resource_type: 'video', resource_url: '', topics: ''
  });

  const loadData = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true);
    else setLoading(true);
    setError('');
    const [studentsResult, coursesResult, enrollmentsResult] = await Promise.all([
      supabase.from('students').select('*').order('full_name', { ascending: true }),
      supabase.from('courses').select('*').order('id', { ascending: true }),
      supabase.from('enrollments').select('*')
    ]);
    const firstError = studentsResult.error || coursesResult.error || enrollmentsResult.error;
    if (firstError) setError(firstError.message);
    if (studentsResult.data) setStudents(studentsResult.data as Student[]);
    if (coursesResult.data) setCourses(coursesResult.data as Course[]);
    if (enrollmentsResult.data) setEnrollments(enrollmentsResult.data as Enrollment[]);
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => { void loadData(); }, [loadData]);

  const filteredStudents = useMemo(() => students.filter(student => {
    const haystack = `${student.full_name || ''} ${student.email || ''} ${student.whatsapp_number || ''}`.toLowerCase();
    return haystack.includes(searchTerm.toLowerCase());
  }), [students, searchTerm]);

  const enrolledCount = useMemo(() => new Set(enrollments.map(item => item.student_id)).size, [enrollments]);
  const videosCount = useMemo(() => courses.filter(course => Boolean(course.video_id?.trim())).length, [courses]);

  const updateExamYear = async (studentId: string, examYear: "2027" | "2028") => {
    setError("");
    const { error: updateError } = await supabase.from("students").update({ exam_year: examYear }).eq("id", studentId);
    if (updateError) { setError(updateError.message); return; }
    setStudents(current => current.map(student => student.id === studentId ? { ...student, exam_year: examYear } : student));
    setNotice("Student examination year updated.");
  };

  const toggleEnrollment = async (studentId: string, courseId: number) => {
    setNotice('');
    const exists = enrollments.some(item => item.student_id === studentId && item.course_id === courseId);
    const result = exists
      ? await supabase.from('enrollments').delete().match({ student_id: studentId, course_id: courseId })
      : await supabase.from('enrollments').insert({ student_id: studentId, course_id: courseId });
    if (result.error) { setError(result.error.message); return; }
    setNotice(exists ? 'Course access removed.' : 'Course access granted.');
    await loadData(true);
  };

  const removeStudent = async (studentId: string) => {
    if (!window.confirm('Remove this student record? This does not delete their authentication account.')) return;
    const { error: deleteError } = await supabase.from('students').delete().match({ id: studentId });
    if (deleteError) { setError(deleteError.message); return; }
    setNotice('Student record removed.');
    await loadData(true);
  };

  const resetForm = () => {
    setIsEditingCourse(false);
    setEditingCourseId(null);
    setFormData({ title: '', sub: '', duration: '', description: '', video_id: '', pdf_url: '', resource_type: 'video', resource_url: '', topics: '' });
  };

  const editCourse = (course: Course) => {
    setIsEditingCourse(true);
    setEditingCourseId(course.id);
    setFormData({
      title: course.title || '',
      sub: course.sub || '',
      duration: course.duration || '',
      description: course.description || '',
      video_id: course.video_id || '',
      pdf_url: course.pdf_url || '',
      topics: Array.isArray(course.topics) ? course.topics.join(', ') : course.topics || ''
    });
    setActiveTab('courses');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCourseSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    const payload = {
      title: formData.title.trim(),
      sub: formData.sub.trim(),
      duration: formData.duration.trim(),
      description: formData.description.trim(),
      video_id: formData.video_id.trim() || null,
      pdf_url: formData.pdf_url.trim() || null,
      topics: formData.topics.split(',').map(topic => topic.trim()).filter(Boolean)
    };
    const result = isEditingCourse && editingCourseId
      ? await supabase.from('courses').update(payload).eq('id', editingCourseId)
      : await supabase.from('courses').insert(payload);
    setSaving(false);
    if (result.error) { setError(result.error.message); return; }
    setNotice(isEditingCourse ? 'Course updated.' : 'Course created.');
    resetForm();
    await loadData(true);
  };

  const deleteCourse = async (id: number) => {
    if (!window.confirm('Delete this course? Existing student enrollments may also need to be removed.')) return;
    const { error: deleteError } = await supabase.from('courses').delete().eq('id', id);
    if (deleteError) { setError(deleteError.message); return; }
    setNotice('Course deleted.');
    await loadData(true);
  };

  const navItems: { id: AdminTab; label: string; icon: React.ElementType }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'students', label: 'Students', icon: Users },
    { id: 'videos', label: 'Video library', icon: PlayCircle },
    { id: 'courses', label: 'Courses', icon: BookOpen }
  ];

  if (loading) {
    return <div className="min-h-screen bg-[#f5f5f7] flex items-center justify-center text-slate-500">
      <div className="flex items-center gap-3 rounded-2xl border border-white bg-white/80 px-6 py-5 shadow-sm">
        <RefreshCw className="animate-spin text-slate-400" size={19} />
        <span className="text-sm font-medium tracking-wide">Preparing your workspace…</span>
      </div>
    </div>;
  }

  return (
    <div className="min-h-screen bg-[#f5f5f7] text-[#1d1d1f] font-sans">
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        <aside className="hidden w-[248px] shrink-0 border-r border-black/[0.06] bg-white/75 px-5 py-7 backdrop-blur-xl lg:flex lg:flex-col">
          <div className="mb-10 flex items-center gap-3 px-2">
            <div className="grid h-10 w-10 place-items-center rounded-[14px] bg-[#1d1d1f] text-white shadow-sm"><Activity size={19} /></div>
            <div><p className="text-[14px] font-semibold tracking-tight">Indika Maths</p><p className="text-[11px] text-slate-400">ADMIN WORKSPACE</p></div>
          </div>
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">Workspace</p>
          <nav className="space-y-1">
            {navItems.map(item => {
              const Icon = item.icon;
              return <button key={item.id} onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium transition-all ${activeTab === item.id ? 'bg-[#1d1d1f] text-white shadow-md shadow-black/10' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'}`}>
                <Icon size={17} strokeWidth={1.8} />{item.label}
                {item.id === 'videos' && <span className={`ml-auto rounded-full px-2 py-0.5 text-[10px] ${activeTab === item.id ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-500'}`}>{videosCount}</span>}
              </button>;
            })}
          </nav>
          <div className="mt-auto rounded-2xl border border-slate-100 bg-[#f8f8fa] p-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold"><ShieldCheck size={15} className="text-emerald-600" /> Admin access</div>
            <p className="text-[11px] leading-relaxed text-slate-500">Your workspace is available to verified administrators only.</p>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-5 sm:px-7 sm:py-8 lg:px-10">
          <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="mb-1 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400"><span>Workspace</span><span>/</span><span className="text-slate-600">{navItems.find(item => item.id === activeTab)?.label}</span></div>
              <h1 className="text-[28px] font-semibold tracking-[-0.04em] sm:text-[34px]">{activeTab === 'overview' ? 'Good to see you.' : navItems.find(item => item.id === activeTab)?.label}</h1>
              <p className="mt-1 text-[13px] text-slate-500">Manage your learning platform in one place.</p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => void loadData(true)} disabled={refreshing} className="grid h-10 w-10 place-items-center rounded-full border border-black/[0.07] bg-white text-slate-500 shadow-sm transition hover:bg-slate-50" title="Refresh data"><RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} /></button>
              <button onClick={onViewStudentSite} className="rounded-full border border-black/[0.08] bg-white px-4 py-2.5 text-[12px] font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50">Student site <ArrowUpRight size={14} className="ml-1 inline" /></button>
              <button onClick={onLogout} className="grid h-10 w-10 place-items-center rounded-full bg-[#1d1d1f] text-white transition hover:bg-black" title="Log out"><LogOut size={16} /></button>
            </div>
          </header>

          <div className="mb-5 flex gap-1 overflow-x-auto rounded-2xl border border-black/[0.05] bg-white p-1 shadow-sm lg:hidden">
            {navItems.map(item => { const Icon = item.icon; return <button key={item.id} onClick={() => setActiveTab(item.id)} className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium ${activeTab === item.id ? 'bg-[#1d1d1f] text-white' : 'text-slate-500'}`}><Icon size={14} />{item.label}</button>; })}
          </div>

          {error && <div role="alert" className="mb-5 flex items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700"><span>{error}</span><button onClick={() => setError('')} aria-label="Dismiss error"><X size={16} /></button></div>}
          {notice && <div className="mb-5 flex items-center gap-2 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-700"><CheckCircle2 size={16} />{notice}<button className="ml-auto" onClick={() => setNotice('')} aria-label="Dismiss notice"><X size={15} /></button></div>}

          {activeTab === 'overview' && <>
            <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { label: 'Total students', value: students.length, icon: Users, note: 'Registered profiles' },
                { label: 'Active learners', value: enrolledCount, icon: CheckCircle2, note: 'With course access' },
                { label: 'Courses', value: courses.length, icon: BookOpen, note: 'In your library' },
                { label: 'Videos available', value: videosCount, icon: Video, note: 'Ready to preview' }
              ].map(metric => { const Icon = metric.icon; return <div key={metric.label} className="rounded-[22px] border border-black/[0.05] bg-white p-5 shadow-[0_3px_16px_rgba(0,0,0,0.025)]">
                <div className="mb-5 flex items-center justify-between"><span className="text-[12px] font-medium text-slate-500">{metric.label}</span><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#f5f5f7] text-slate-600"><Icon size={17} /></span></div>
                <p className="text-[32px] font-semibold tracking-[-0.05em]">{metric.value}</p><p className="mt-1 text-[11px] text-slate-400">{metric.note}</p>
              </div>; })}
            </section>
            <section className="grid grid-cols-1 gap-5 xl:grid-cols-[1.35fr_1fr]">
              <div className="rounded-[22px] border border-black/[0.05] bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-5 flex items-center justify-between"><div><h2 className="text-[16px] font-semibold tracking-tight">Recently added courses</h2><p className="mt-1 text-[12px] text-slate-400">Your latest learning content</p></div><button onClick={() => setActiveTab('courses')} className="text-[12px] font-semibold text-slate-500 hover:text-black">View all <ArrowUpRight size={13} className="ml-1 inline" /></button></div>
                <div className="space-y-2">
                  {courses.slice(-5).reverse().map(course => <div key={course.id} className="flex items-center gap-3 rounded-xl px-2 py-3 transition hover:bg-slate-50"><div className="grid h-10 w-10 place-items-center rounded-xl bg-[#f5f5f7] text-slate-600"><BookOpen size={17} /></div><div className="min-w-0 flex-1"><p className="truncate text-[13px] font-semibold">{course.title || `Course ${course.id}`}</p><p className="mt-0.5 text-[11px] text-slate-400">{course.duration || 'Duration not set'}</p></div><span className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${course.video_id ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{course.video_id ? 'Video ready' : 'No video'}</span></div>)}
                  {courses.length === 0 && <p className="py-8 text-center text-sm text-slate-400">No courses yet.</p>}
                </div>
              </div>
              <div className="rounded-[22px] border border-black/[0.05] bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-5"><h2 className="text-[16px] font-semibold tracking-tight">Quick actions</h2><p className="mt-1 text-[12px] text-slate-400">Common workspace tasks</p></div>
                <div className="space-y-2">
                  <button onClick={() => { resetForm(); setActiveTab('courses'); }} className="flex w-full items-center gap-3 rounded-xl border border-slate-100 p-3 text-left transition hover:bg-slate-50"><span className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100"><Plus size={16} /></span><span className="flex-1"><b className="block text-[12px]">Create a course</b><small className="text-[11px] text-slate-400">Add a new lesson or revision box</small></span><ArrowUpRight size={15} className="text-slate-400" /></button>
                  <button onClick={() => setActiveTab('videos')} className="flex w-full items-center gap-3 rounded-xl border border-slate-100 p-3 text-left transition hover:bg-slate-50"><span className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100"><Play size={16} /></span><span className="flex-1"><b className="block text-[12px]">Open video library</b><small className="text-[11px] text-slate-400">Preview every course video</small></span><ArrowUpRight size={15} className="text-slate-400" /></button>
                  <button onClick={() => setActiveTab('students')} className="flex w-full items-center gap-3 rounded-xl border border-slate-100 p-3 text-left transition hover:bg-slate-50"><span className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100"><Users size={16} /></span><span className="flex-1"><b className="block text-[12px]">Manage student access</b><small className="text-[11px] text-slate-400">Grant or revoke course access</small></span><ArrowUpRight size={15} className="text-slate-400" /></button>
                </div>
              </div>
            </section>
          </>}

          {activeTab === 'students' && <section className="overflow-hidden rounded-[22px] border border-black/[0.05] bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
              <div><h2 className="text-[15px] font-semibold">Student directory</h2><p className="mt-1 text-[11px] text-slate-400">{students.length} student profiles</p></div>
              <div className="relative w-full sm:w-72"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={searchTerm} onChange={event => setSearchTerm(event.target.value)} placeholder="Search students…" className="w-full rounded-full border border-slate-200 bg-[#f8f8fa] py-2.5 pl-9 pr-4 text-[12px] outline-none transition focus:border-slate-400" /></div>
            </div>
            <div className="overflow-x-auto"><table className="w-full min-w-[860px] text-left">
              <thead><tr className="bg-[#fafafa] text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400"><th className="px-5 py-3">Student</th><th className="px-4 py-3">Contact</th><th className="px-4 py-3">A/L year</th><th className="px-4 py-3">Course access</th><th className="px-4 py-3">Revision 1 EV access</th><th className="px-4 py-3 text-right">Action</th></tr></thead>
              <tbody>{filteredStudents.map(student => {
                const studentEnrollments = enrollments.filter(item => item.student_id === student.id);
                return <tr key={student.id} className="border-t border-slate-100 align-top hover:bg-slate-50/70">
                  <td className="px-5 py-4"><div className="flex items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f0f0f2] text-[11px] font-semibold text-slate-600">{initials(student.full_name)}</span><span><b className="block text-[12px]">{student.full_name || 'Unnamed student'}</b><small className="text-[10px] text-slate-400">{student.email || 'No email'}</small></span></div></td>
                  <td className="px-4 py-4 text-[11px] text-slate-500">{student.whatsapp_number || '—'}</td>
                  <td className="px-4 py-4"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-medium text-slate-600">{studentEnrollments.length} / {courses.length} courses</span></td>
                  <td className="max-w-[280px] px-4 py-4"><div className="grid grid-cols-1 gap-2 sm:grid-cols-2">{courses.map(course => { const granted = studentEnrollments.some(item => item.course_id === course.id); const isRevisionOne = /revision\s*1|rev\s*1|rev-01/i.test(`${course.title || ''} ${course.sub || ''}`) || course.id === 1; return <button key={course.id} onClick={() => void toggleEnrollment(student.id, course.id)} title={`${granted ? 'Revoke' : 'Grant'} ${course.title || course.id}`} className={`flex min-w-[145px] items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-[10px] font-semibold transition ${granted ? 'border-emerald-200 bg-emerald-50 text-emerald-800 shadow-sm hover:border-red-200 hover:bg-red-50 hover:text-red-700' : 'border-slate-200 bg-white text-slate-500 hover:border-slate-400 hover:bg-slate-50'} ${isRevisionOne ? 'ring-1 ring-orange-300/70' : ''}`}><span className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border ${granted ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-300 bg-white text-transparent'}`}><Check size={12} strokeWidth={3}/></span><span className="min-w-0 flex-1"><span className="block truncate">{isRevisionOne ? 'REVISION 1 EV' : (course.title || `COURSE #${course.id}`)}</span><span className="mt-0.5 block text-[9px] font-medium opacity-65">{granted ? 'ACCESS GRANTED' : 'TAP TO GRANT'}</span></span><span className={`h-1.5 w-1.5 rounded-full ${granted ? 'bg-emerald-500' : 'bg-slate-300'}`} /></button>; })}</div></td>
                  <td className="px-4 py-4 text-right"><button onClick={() => void removeStudent(student.id)} className="rounded-full p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600" title="Remove student record"><Trash2 size={15} /></button></td>
                </tr>;
              })}</tbody>
            </table></div>
            {filteredStudents.length === 0 && <p className="p-10 text-center text-sm text-slate-400">No matching students found.</p>}
          </section>}

          {activeTab === 'videos' && <section>
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-[16px] font-semibold tracking-tight">All course videos</h2><p className="mt-1 text-[12px] text-slate-500">Admin preview is not restricted by student enrollment status.</p></div><span className="rounded-full bg-white px-3 py-1.5 text-[11px] font-medium text-slate-500 shadow-sm">{videosCount} videos attached</span></div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
              {courses.map(course => {
                const source = getVideoSource(course.video_id);
                return <article key={course.id} className="overflow-hidden rounded-[22px] border border-black/[0.05] bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                  <button onClick={() => source && setSelectedVideo(course)} disabled={!source} className="group relative block aspect-video w-full overflow-hidden bg-[#17171a] text-left disabled:cursor-default">
                    {source?.type === 'file' ? <video src={source.url} preload="metadata" className="h-full w-full object-cover opacity-80" /> : <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-slate-800 to-black"><Video size={34} className="text-white/40" /></div>}
                    <span className="absolute inset-0 grid place-items-center bg-black/10 transition group-hover:bg-black/30"><span className="grid h-12 w-12 place-items-center rounded-full border border-white/30 bg-white/20 text-white shadow-lg backdrop-blur-md"><Play size={19} fill="currentColor" /></span></span>
                    {!source && <span className="absolute bottom-3 left-3 rounded-full bg-black/60 px-2.5 py-1 text-[10px] text-white/80"><LockKeyhole size={10} className="mr-1 inline" /> No video attached</span>}
                  </button>
                  <div className="p-4"><div className="mb-2 flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="truncate text-[14px] font-semibold">{course.title || `Course ${course.id}`}</h3><p className="mt-1 truncate text-[11px] text-slate-400">{course.sub || 'Video lesson'}</p></div><span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-medium ${source ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{source ? 'Available' : 'Missing'}</span></div>
                    <div className="flex items-center justify-between border-t border-slate-100 pt-3"><span className="flex items-center gap-1.5 text-[11px] text-slate-400"><Clock3 size={12} />{course.duration || 'Duration not set'}</span><button onClick={() => editCourse(course)} className="text-[11px] font-semibold text-slate-500 hover:text-black"><Pencil size={12} className="mr-1 inline" /> Edit video</button></div>
                  </div>
                </article>;
              })}
            </div>
            {courses.length === 0 && <div className="rounded-[22px] border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-400">No courses have been created yet.</div>}
          </section>}

          {activeTab === 'courses' && <div className="grid grid-cols-1 items-start gap-5 2xl:grid-cols-[1.2fr_0.8fr]">
            <section className="rounded-[22px] border border-black/[0.05] bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between"><div><h2 className="text-[15px] font-semibold">Course catalogue</h2><p className="mt-1 text-[11px] text-slate-400">{courses.length} courses</p></div><button onClick={() => { resetForm(); }} className="rounded-full bg-[#1d1d1f] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-black"><Plus size={13} className="mr-1 inline" /> New course</button></div>
              <div className="space-y-2">{courses.map(course => <div key={course.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-100 p-3 transition hover:bg-slate-50"><div className="grid h-10 w-10 place-items-center rounded-xl bg-[#f4f4f6] text-slate-600"><BookOpen size={17} /></div><div className="min-w-0 flex-1"><p className="truncate text-[12px] font-semibold">{course.title || `Course ${course.id}`}</p><p className="mt-0.5 truncate text-[10px] text-slate-400">{course.sub || 'No subtitle'} · {course.duration || 'No duration'}</p></div><span className={`rounded-full px-2.5 py-1 text-[10px] ${course.video_id ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{course.video_id ? 'Video linked' : 'No video'}</span><button onClick={() => editCourse(course)} className="rounded-full p-2 text-slate-400 hover:bg-slate-200 hover:text-slate-800" title="Edit course"><Pencil size={14} /></button><button onClick={() => void deleteCourse(course.id)} className="rounded-full p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" title="Delete course"><Trash2 size={14} /></button></div>)}</div>
            </section>
            <section className="rounded-[22px] border border-black/[0.05] bg-white p-5 shadow-sm">
              <div className="mb-5 flex items-center justify-between"><div><h2 className="text-[15px] font-semibold">{isEditingCourse ? 'Edit course' : 'Create a course'}</h2><p className="mt-1 text-[11px] text-slate-400">Course details and video source</p></div>{isEditingCourse && <button onClick={resetForm} className="rounded-full p-2 text-slate-400 hover:bg-slate-100" title="Cancel editing"><X size={15} /></button>}</div>
              <form onSubmit={handleCourseSubmit} className="space-y-3.5">
                {([{key:'title',label:'Course title',placeholder:'Revision 1 Video Box',required:true},{key:'sub',label:'Subtitle',placeholder:'Model Paper 01 Review',required:true},{key:'duration',label:'Duration',placeholder:'1h 45m',required:true},{key:'video_id',label:'Video URL or ID',placeholder:'Paste a video URL or video ID',required:false},{key:'pdf_url',label:'PDF link · GitHub or direct URL',placeholder:'Paste GitHub PDF link or raw PDF URL',required:false},{key:'resource_url',label:'Additional resource URL · GitHub or hosted link',placeholder:'Paste a PDF, video, image or learning link',required:false},{key:'topics',label:'Topics · comma separated',placeholder:'Algebra, Calculus, Trigonometry',required:true}] as const).map(field => <label key={field.key} className="block"><span className="mb-1.5 block text-[11px] font-medium text-slate-500">{field.label}</span><input required={field.required} value={formData[field.key]} onChange={event => setFormData(current => ({...current, [field.key]: event.target.value}))} placeholder={field.placeholder} className="w-full rounded-xl border border-slate-200 bg-[#fafafa] px-3.5 py-3 text-[12px] outline-none transition placeholder:text-slate-300 focus:border-slate-400 focus:bg-white" /></label>)}
                <label className="block"><span className="mb-1.5 block text-[11px] font-medium text-slate-500">Resource type</span><select value={formData.resource_type} onChange={event => setFormData(current => ({...current, resource_type: event.target.value}))} className="w-full rounded-xl border border-slate-200 bg-[#fafafa] px-3.5 py-3 text-[12px] outline-none focus:border-slate-400"><option value="video">Video</option><option value="pdf">PDF / document</option><option value="image">Image</option><option value="link">External learning link</option></select></label>
                <label className="block"><span className="mb-1.5 block text-[11px] font-medium text-slate-500">Description</span><textarea required rows={4} value={formData.description} onChange={event => setFormData(current => ({...current, description: event.target.value}))} placeholder="Describe this lesson…" className="w-full resize-y rounded-xl border border-slate-200 bg-[#fafafa] px-3.5 py-3 text-[12px] outline-none transition placeholder:text-slate-300 focus:border-slate-400 focus:bg-white" /></label>
                <button type="submit" disabled={saving} className="w-full rounded-full bg-[#1d1d1f] py-3 text-[12px] font-semibold text-white transition hover:bg-black disabled:opacity-50">{saving ? 'Saving…' : isEditingCourse ? 'Save changes' : 'Create course'}</button>
              </form>
            </section>
          </div>}
        </main>
      </div>

      {selectedVideo && (() => {
        const source = getVideoSource(selectedVideo.video_id);
        if (!source) return null;
        return <div role="dialog" aria-modal="true" aria-label={selectedVideo.title || 'Video preview'} className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onClick={() => setSelectedVideo(null)}>
          <div className="w-full max-w-5xl overflow-hidden rounded-[22px] bg-[#111] shadow-2xl" onClick={event => event.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 text-white"><div><p className="text-[13px] font-semibold">{selectedVideo.title || 'Video preview'}</p><p className="mt-0.5 text-[10px] text-white/50">Administrator preview · all course content</p></div><button onClick={() => setSelectedVideo(null)} className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20" aria-label="Close video"><X size={17} /></button></div>
            <div className="aspect-video bg-black">{source.type === 'file' ? <video src={source.url} controls autoPlay playsInline className="h-full w-full" /> : <iframe src={source.url} title={selectedVideo.title || 'Course video'} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen className="h-full w-full border-0" />}</div>
          </div>
        </div>;
      })()}
    </div>
  );
}
