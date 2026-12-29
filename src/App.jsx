import { useEffect, useMemo, useState } from 'react';
import sample from './data/questions.json';
import counted from './data/papers.json';
import defaultTopics from './data/topics.json';
import { useStore } from './lib/store.js';
import { weights } from './lib/weightage.js';
import { makePlan, finishedTopics } from './lib/plan.js';
import { diff, today } from './lib/dates.js';
import { readBatch } from './lib/questions.js';
import { useSync } from './lib/useSync.js';
import Today from './views/Today.jsx';
import Learn from './views/Learn.jsx';
import Practice from './views/Practice.jsx';
import Plan from './views/Plan.jsx';
import Weightage from './views/Weightage.jsx';
import Bank from './views/Bank.jsx';
import Progress from './views/Progress.jsx';
import { loadGeneral } from './lib/general.js';
const VIEWS = [['today', 'Today', Today], ['learn', 'Learn', Learn], ['practice', 'Practice', Practice], ['plan', 'Plan', Plan], ['progress', 'Progress', Progress]];
// Setup screens are not in the menu. They open only from their own address: #setup and #weightage.
const SETUP = [['setup', 'Setup', Bank], ['weightage', 'Weightage', Weightage]], ALL = [...VIEWS, ...SETUP];
const fromHash = () => { const h = location.hash.slice(1); return ALL.some(v => v[0] === h) ? h : 'today'; };

export default function App() {
  const [state, update, setState, saveError] = useStore(), cloud = useSync(state, setState);
  const [view, setView] = useState(fromHash), [session, setSession] = useState(null), [site, setSite] = useState([]), [general, setGeneral] = useState([]), [now, setNow] = useState(today), [focus, setFocus] = useState(null);
  useEffect(() => { const f = () => setView(fromHash()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => { const t = setInterval(() => setNow(today()), 30000); return () => clearInterval(t); }, []);
  useEffect(() => { // questions added through GitHub
    if (!__CLOUD__) return;
    (async () => { try {
      const { files } = await (await fetch('./bank/index.json', { cache: 'no-cache' })).json();
      const got = await Promise.all(files.map(async f => { try { return readBatch(await (await fetch('./bank/' + f, { cache: 'no-cache' })).text()).good; } catch { return []; } }));
      setSite(got.flat());
    } catch { /* offline: the built-in and imported questions still work */ } })();
  }, []);
  useEffect(() => { if (__CLOUD__) loadGeneral(part => setGeneral(g => [...g, ...part])).catch(() => {}); }, []);
  const go = v => { if (v !== 'learn') setFocus(null); location.hash = v; setView(v); scrollTo(0, 0); };
  const { settings, topics, papers, progress, replanFrom } = state;
  const bank = useMemo(() => [...new Map([...sample.questions, ...general, ...site, ...state.batches.flatMap(b => b.questions)].map(q => [q.id, q])).values()], [site, general, state.batches]);
  const own = topics[0]?.id === defaultTopics[0].id, lead = own ? 'purchase' : null; // built-in paper counts fit only the built-in syllabus
  const ranked = useMemo(() => weights(topics, own ? [...counted.papers, ...papers] : papers), [topics, papers, own]);
  const plan = useMemo(() => {
    const base = makePlan(settings, ranked.list, [], lead);
    if (!replanFrom || replanFrom <= settings.start || replanFrom >= settings.examDate) return base;
    const done = Object.entries(progress.finished).filter(([, d]) => d <= replanFrom).map(([id]) => id), shift = diff(settings.start, replanFrom);
    return [...base.slice(0, shift), ...makePlan({ ...settings, start: replanFrom }, ranked.list, done, lead).map(d => ({ ...d, day: d.day + shift }))];
  }, [settings, ranked, replanFrom, progress.finished]);
  const name = id => topics.find(t => t.id === id)?.name || id;
  const setProgress = f => update(s => ({ progress: f(s.progress) }));
  const toggleDay = date => setProgress(p => {
    const doneDays = { ...p.doneDays, [date]: !p.doneDays[date] }, finished = { ...p.finished }, now2 = finishedTopics(plan, doneDays);
    plan.find(d => d.date === date)?.blocks.forEach(b => { if (now2.includes(b.topicId)) finished[b.topicId] ||= today(); else if (!doneDays[date]) delete finished[b.topicId]; });
    return { ...p, doneDays, finished };
  });
  const start = s => { setSession({ ...s, key: Date.now() }); go('practice'); };
  const showNode = id => { setSession(null); go('learn'); setFocus(id); };
  const missed = plan.filter(d => d.date < now && d.type === 'study' && !progress.doneDays[d.date] && d.date >= (replanFrom || ''));
  const ctx = { state, update, cloud, setProgress, bank, ranked, plan, name, now, go, start, session, setSession, toggleDay, missed, focus, showNode, counted: own ? counted : null, replan: () => update({ replanFrom: now > settings.start ? now : null }) };
  const View = ALL.find(v => v[0] === view)[2];
  return <div className="min-h-dvh pb-24 md:pb-0">
    <header className="bg-brand text-onbrand"><div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
      <div><div className="font-display text-lg leading-tight font-bold">Exam sprint</div><div className="truncate text-sm opacity-90">{settings.name}</div></div>
      <nav aria-label="Main" className="hidden gap-1 md:flex">{VIEWS.map(([id, l]) => <button key={id} onClick={() => go(id)} aria-current={view === id ? 'page' : undefined} className={`min-h-11 rounded-md px-4 font-semibold ${view === id ? 'bg-white text-[#1240e0]' : 'hover:bg-white/15'}`}>{l}</button>)}</nav>
    </div></header>
    {saveError && <p role="alert" className="bg-missbg px-4 py-2 text-center text-miss">This browser is not saving your progress. Use the app in a normal (not private) window.</p>}
    <main className="mx-auto max-w-5xl px-4 py-6"><View key={view + (focus || '')} {...ctx} /></main>
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] md:hidden">
      {VIEWS.map(([id, l]) => <button key={id} onClick={() => go(id)} aria-current={view === id ? 'page' : undefined} className={`min-h-14 border-t-4 text-[13px] font-semibold ${view === id ? 'border-link text-link' : 'border-transparent text-soft'}`}>{l}</button>)}
    </nav>
  </div>;
}
