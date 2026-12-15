import React, { useMemo, useState } from 'react';
import {
  ArrowLeft, ArrowUpRight, BookOpen, CheckCircle2, ChevronRight, FileText,
  Folder, Grid2X2, Home, LayoutList, LockKeyhole, LogOut, Moon, PlayCircle,
  Search, ShieldCheck, Sun, X
} from 'lucide-react';

type Course = {
  id: number | string;
  title?: string;
  sub?: string;
  duration?: string;
  description?: string;
  topics?: string[] | string | null;
  isLocked?: boolean;
  badge?: string;
  video_id?: string | null;
  pdf_url?: string | null;
  resource_type?: 'video' | 'pdf' | 'image' | 'link' | string | null;
  resource_url?: string | null;
  thumbnail_url?: string | null;
};

type Props = {
  courses: Course[];
  currentUser: any;
  isAdmin: boolean;
  onOpenAdmin: () => void;
  onLogout: () => void;
};

const getTopics = (value: Course['topics']) => {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed.filter(Boolean);
    } catch {
      return value.split(',').map(item => item.trim()).filter(Boolean);
    }
  }
  return [];
};

const getResourceUrl = (course: Course) => {
  const value = course.resource_url?.trim() || course.pdf_url?.trim() || course.video_id?.trim();
  if (!value) return '';
  if (/^https?:\/\//i.test(value)) return value;
  if (course.resource_type === 'video' || course.video_id) {
    return `https://www.youtube.com/watch?v=${encodeURIComponent(value)}`;
  }
  return '';
};

const initials = (name: string) =>
  name.trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase() || '').join('') || 'ST';

export default function StudentFinderOS({ courses, currentUser, isAdmin, onOpenAdmin, onLogout }: Props) {
  const [query, setQuery] = useState('');
  const [section, setSection] = useState<'all' | 'available' | 'locked' | 'pdf' | 'video'>('all');
  const [selected, setSelected] = useState<Course | null>(null);
  const [listView, setListView] = useState(false);
  const [dark, setDark] = useState(true);

  const metadata = currentUser?.user_metadata || {};
  const displayName = metadata.full_name || currentUser?.email?.split('@')[0] || 'Student';
  const batch = metadata.exam_year ? `A/L ${metadata.exam_year}` : 'Combined Mathematics';
  const avatar = initials(displayName);

  const filtered = useMemo(() => courses.filter(course => {
    const topics = getTopics(course.topics);
    const searchable = [course.title, course.sub, course.description, ...topics].join(' ').toLowerCase();
    if (query && !searchable.includes(query.toLowerCase())) return false;
    if (section === 'available' && course.isLocked) return false;
    if (section === 'locked' && !course.isLocked) return false;
    if (section === 'pdf' && !(course.resource_type === 'pdf' || course.pdf_url)) return false;
    if (section === 'video' && !(course.resource_type === 'video' || course.video_id)) return false;
    return true;
  }), [courses, query, section]);

  const openResource = (course: Course, kind: 'primary' | 'pdf' = 'primary') => {
    if (course.isLocked && !isAdmin) return;
    const url = kind === 'pdf' ? course.pdf_url?.trim() : getResourceUrl(course);
    if (url && /^https?:\/\//i.test(url)) window.open(url, '_blank', 'noopener,noreferrer');
  };

  const shell = dark
    ? 'bg-[#08090d] text-[#f5f5f7]'
    : 'bg-[#f5f5f7] text-[#1d1d1f]';
  const surface = dark
    ? 'border-white/[0.09] bg-white/[0.045]'
    : 'border-black/[0.07] bg-white/80';
  const muted = dark ? 'text-white/45' : 'text-[#86868b]';

  const navItems = [
    { id: 'all' as const, label: 'All courses', icon: Folder, count: courses.length },
    { id: 'available' as const, label: 'Available to me', icon: CheckCircle2, count: courses.filter(c => !c.isLocked).length },
    { id: 'locked' as const, label: 'Locked', icon: LockKeyhole, count: courses.filter(c => c.isLocked).length },
    { id: 'video' as const, label: 'Video lessons', icon: PlayCircle, count: courses.filter(c => c.resource_type === 'video' || c.video_id).length },
    { id: 'pdf' as const, label: 'PDF materials', icon: FileText, count: courses.filter(c => c.resource_type === 'pdf' || c.pdf_url).length }
  ];

  return (
    <div className={`min-h-screen h-[100dvh] overflow-hidden font-sans transition-colors duration-300 ${shell}`}>
      <header className={`relative z-20 flex h-[68px] items-center justify-between gap-4 border-b px-4 sm:px-6 ${dark ? 'border-white/10 bg-[#101116]/85' : 'border-black/10 bg-white/85'} backdrop-blur-2xl`}>
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#3b82f6] to-[#6366f1] text-white shadow-lg shadow-blue-500/20">
            <BookOpen size={18} />
          </div>
          <div className="min-w-0">
            <div className="truncate text-[13px] font-bold tracking-tight">Maths with Indika</div>
            <div className={`text-[10px] font-medium tracking-[.14em] ${muted}`}>STUDENT FINDER OS</div>
          </div>
        </div>

        <div className="hidden max-w-[520px] flex-1 sm:block">
          <div className={`flex items-center gap-2 rounded-xl border px-3 py-2 ${surface}`}>
            <Search size={15} className={muted} />
            <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search courses, topics and materials…" className="w-full bg-transparent text-xs outline-none placeholder:text-current/35" />
            <kbd className={`rounded-md px-1.5 py-0.5 text-[10px] ${dark ? 'bg-white/10 text-white/45' : 'bg-black/5 text-black/45'}`}>⌘ K</kbd>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {isAdmin && <button onClick={onOpenAdmin} className="hidden rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-[11px] font-bold text-amber-300 transition hover:bg-amber-400/20 sm:inline-flex">Admin Studio <ArrowUpRight size={13} className="ml-1" /></button>}
          <button onClick={() => setDark(value => !value)} aria-label="Toggle appearance" className={`grid h-9 w-9 place-items-center rounded-xl border transition ${surface}`}>{dark ? <Sun size={16} /> : <Moon size={16} />}</button>
          <div className={`hidden h-9 w-9 place-items-center rounded-full text-xs font-bold sm:grid ${dark ? 'bg-white text-black' : 'bg-[#1d1d1f] text-white'}`}>{avatar}</div>
        </div>
      </header>

      <div className="flex h-[calc(100dvh-68px)] min-h-0">
        <aside className={`hidden w-[250px] shrink-0 flex-col border-r p-4 lg:flex ${dark ? 'border-white/10 bg-[#0d0e13]' : 'border-black/10 bg-white/65'}`}>
          <div className={`mb-5 rounded-2xl border p-3 ${surface}`}>
            <div className="flex items-center gap-3">
              <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold ${dark ? 'bg-white text-black' : 'bg-[#1d1d1f] text-white'}`}>{avatar}</div>
              <div className="min-w-0">
                <div className="truncate text-xs font-bold">{displayName}</div>
                <div className="mt-0.5 text-[10px] text-blue-400">{batch}</div>
              </div>
            </div>
          </div>
          <div className={`mb-2 px-2 text-[10px] font-bold uppercase tracking-[.16em] ${muted}`}>Library</div>
          <nav className="space-y-1">
            {navItems.map(item => {
              const Icon = item.icon;
              return <button key={item.id} onClick={() => { setSection(item.id); setSelected(null); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs transition ${section === item.id ? (dark ? 'bg-white/10 text-white' : 'bg-black/[0.06] text-black') : `${muted} hover:bg-white/[0.06]`}`}>
                <Icon size={15} /><span className="flex-1">{item.label}</span><span className="text-[10px] opacity-60">{item.count}</span>
              </button>;
            })}
          </nav>
          <div className="mt-auto space-y-2 pt-5">
            {isAdmin && <button onClick={onOpenAdmin} className="flex w-full items-center gap-3 rounded-xl border border-amber-400/20 bg-amber-400/10 px-3 py-2.5 text-left text-xs font-semibold text-amber-300"><ShieldCheck size={15} /> Admin Studio</button>}
            <button onClick={onLogout} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs ${muted} hover:bg-white/[0.06]`}><LogOut size={15} /> Sign out</button>
          </div>
        </aside>

        <main className="min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[1500px] p-4 pb-24 sm:p-7 lg:p-9">
            <div className={`mb-7 flex flex-col justify-between gap-4 rounded-[26px] border p-5 sm:p-7 md:flex-row md:items-center ${dark ? 'border-white/10 bg-[linear-gradient(115deg,rgba(59,130,246,.13),rgba(255,255,255,.025)_48%,rgba(99,102,241,.08))]' : 'border-black/[0.07] bg-white'} shadow-2xl shadow-black/10`}>
              <div>
                <div className={`mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.18em] ${dark ? 'text-blue-300' : 'text-blue-600'}`}><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Your learning library</div>
                <h1 className="text-2xl font-bold tracking-[-.045em] sm:text-3xl">Find your next lesson.</h1>
                <p className={`mt-2 max-w-xl text-xs leading-6 ${muted}`}>Browse your course folders, open lesson resources and keep your study materials in one place.</p>
              </div>
              <div className="flex gap-2">
                <div className={`rounded-2xl border px-4 py-3 ${surface}`}><div className="text-xl font-bold tabular-nums">{courses.length}</div><div className={`text-[10px] ${muted}`}>Course folders</div></div>
                <div className={`rounded-2xl border px-4 py-3 ${surface}`}><div className="text-xl font-bold tabular-nums">{courses.filter(c => !c.isLocked).length}</div><div className={`text-[10px] ${muted}`}>Available</div></div>
              </div>
            </div>

            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className={`mb-1 flex items-center gap-1.5 text-[10px] ${muted}`}><Home size={12} /> Library <ChevronRight size={11} /> {navItems.find(item => item.id === section)?.label}</div>
                <h2 className="text-lg font-bold tracking-tight">{selected ? selected.title : navItems.find(item => item.id === section)?.label}</h2>
              </div>
              <div className="flex items-center gap-2">
                <div className={`flex items-center gap-2 rounded-xl border px-3 py-2 sm:hidden ${surface}`}><Search size={14} className={muted} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search…" className="w-32 bg-transparent text-xs outline-none" /></div>
                <button onClick={() => setListView(false)} aria-label="Grid view" className={`rounded-lg p-2 ${!listView ? 'bg-blue-500/15 text-blue-400' : muted}`}><Grid2X2 size={16} /></button>
                <button onClick={() => setListView(true)} aria-label="List view" className={`rounded-lg p-2 ${listView ? 'bg-blue-500/15 text-blue-400' : muted}`}><LayoutList size={16} /></button>
              </div>
            </div>

            {selected ? (
              <section className={`rounded-3xl border p-5 sm:p-7 ${surface}`}>
                <button onClick={() => setSelected(null)} className={`mb-6 inline-flex items-center gap-2 text-xs font-semibold ${muted} hover:text-current`}><ArrowLeft size={14} /> Back to folders</button>
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                  <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-blue-500/15 text-blue-400"><Folder size={31} /></div>
                  <div className="min-w-0 flex-1">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-blue-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-blue-400">Course folder</span>
                      {selected.isLocked && !isAdmin && <span className="rounded-full bg-amber-400/10 px-2.5 py-1 text-[10px] font-bold text-amber-300">Access restricted</span>}
                    </div>
                    <h3 className="text-2xl font-bold tracking-tight">{selected.title || 'Untitled course'}</h3>
                    <p className={`mt-2 text-sm ${muted}`}>{selected.description || selected.sub || 'Course materials and lesson resources.'}</p>
                    {selected.duration && <p className={`mt-2 text-[11px] ${muted}`}>{selected.duration}</p>}
                  </div>
                </div>
                <div className="mt-7 grid gap-4 lg:grid-cols-[1.2fr_.8fr]">
                  <div className={`rounded-2xl border p-4 ${surface}`}>
                    <h4 className="mb-3 text-xs font-bold">Topics in this folder</h4>
                    {getTopics(selected.topics).length ? <div className="flex flex-wrap gap-2">{getTopics(selected.topics).map((topic, index) => <span key={`${topic}-${index}`} className={`rounded-xl border px-3 py-2 text-xs ${surface}`}>{topic}</span>)}</div> : <p className={`text-xs ${muted}`}>No topic list has been added to this course yet.</p>}
                  </div>
                  <div className={`rounded-2xl border p-4 ${surface}`}>
                    <h4 className="mb-3 text-xs font-bold">Learning resources</h4>
                    {selected.isLocked && !isAdmin ? <div className="flex items-center gap-2 text-xs text-amber-300"><LockKeyhole size={15} /> Your account has not been granted access to this course.</div> : <div className="space-y-2">
                      {getResourceUrl(selected) && <button onClick={() => openResource(selected)} className="flex w-full items-center justify-between rounded-xl bg-blue-500 px-3 py-3 text-left text-xs font-bold text-white hover:bg-blue-400"><span className="flex items-center gap-2">{selected.resource_type === 'pdf' ? <FileText size={15} /> : <PlayCircle size={15} />}{selected.resource_type === 'pdf' ? 'Open PDF resource' : selected.resource_type === 'link' ? 'Open course resource' : 'Open video lesson'}</span><ArrowUpRight size={15} /></button>}
                      {selected.pdf_url && selected.resource_type !== 'pdf' && <button onClick={() => openResource(selected, 'pdf')} className={`flex w-full items-center justify-between rounded-xl border px-3 py-3 text-left text-xs font-semibold ${surface}`}><span className="flex items-center gap-2"><FileText size={15} /> Open PDF notes</span><ArrowUpRight size={15} /></button>}
                      {!getResourceUrl(selected) && !selected.pdf_url && <p className={`text-xs ${muted}`}>No resource link has been added to this course yet.</p>}
                    </div>}
                  </div>
                </div>
              </section>
            ) : filtered.length ? (
              <div className={listView ? 'space-y-2' : 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4'}>
                {filtered.map(course => {
                  const topics = getTopics(course.topics);
                  return <button key={course.id} onClick={() => setSelected(course)} className={`group text-left transition-all duration-200 hover:-translate-y-1 ${listView ? `flex items-center gap-4 rounded-2xl border p-4 ${surface}` : `flex min-h-[210px] flex-col rounded-[23px] border p-5 ${surface} hover:border-blue-400/40 hover:shadow-xl hover:shadow-blue-500/[0.06]`}`}>
                    <div className="flex w-full items-start justify-between gap-3">
                      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-blue-500/12 text-blue-400 transition group-hover:scale-105"><Folder size={25} /></div>
                      {course.isLocked && !isAdmin ? <LockKeyhole size={15} className="mt-1 text-amber-300" /> : <ArrowUpRight size={15} className={`${muted} transition group-hover:text-blue-400`} />}
                    </div>
                    <div className={listView ? 'min-w-0 flex-1' : 'mt-5'}>
                      <h3 className="truncate text-sm font-bold tracking-tight">{course.title || 'Untitled course'}</h3>
                      <p className={`mt-1 line-clamp-2 text-xs leading-5 ${muted}`}>{course.sub || course.description || 'Open folder to view lessons and materials.'}</p>
                      <div className={`mt-3 flex flex-wrap items-center gap-2 text-[10px] ${muted}`}><span>{topics.length} {topics.length === 1 ? 'topic' : 'topics'}</span><span>·</span><span>{course.resource_type || (course.video_id ? 'video' : course.pdf_url ? 'pdf' : 'folder')}</span></div>
                    </div>
                    {!listView && <div className={`mt-auto flex w-full items-center justify-between border-t pt-4 text-[10px] ${dark ? 'border-white/10' : 'border-black/10'} `}><span className={course.isLocked && !isAdmin ? 'text-amber-300' : 'text-emerald-400'}>{course.isLocked && !isAdmin ? 'Access restricted' : 'Ready to explore'}</span><span className={muted}>Open folder <ChevronRight size={12} className="inline" /></span></div>}
                  </button>;
                })}
              </div>
            ) : (
              <div className={`rounded-3xl border border-dashed p-12 text-center ${surface}`}>
                <Folder size={30} className={`mx-auto mb-3 ${muted}`} />
                <h3 className="text-sm font-bold">{courses.length ? 'No matching folders' : 'Your library is being prepared'}</h3>
                <p className={`mt-2 text-xs ${muted}`}>{courses.length ? 'Try another search or choose a different library filter.' : 'Course folders will appear here when they are published by your teacher.'}</p>
              </div>
            )}

            <footer className={`mt-10 border-t pt-5 text-[10px] ${dark ? 'border-white/10 text-white/35' : 'border-black/10 text-black/40'}`}>© Maths with Indika · Student Finder OS</footer>
          </div>
        </main>
      </div>
    </div>
  );
}
