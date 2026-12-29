import { useEffect, useMemo, useRef, useState } from 'react';
import { badge, shuffle } from '../lib/questions.js';
import { record } from '../lib/progress.js';
import { placeOf } from '../lib/tree.js';
import { nice, today } from '../lib/dates.js';
const L = ['A', 'B', 'C', 'D'];
export function Badge({ q }) {
  const [open, setOpen] = useState(false), b = badge(q), v = q.verification || {};
  const label = b.state === 'verified' ? `Verified as of ${nice(v.asOf, { day: 'numeric', month: 'short', year: 'numeric' })}` : b.state === 'old' ? `Check again: last checked ${nice(v.asOf, { day: 'numeric', month: 'short', year: 'numeric' })}` : 'Not double-checked yet';
  return <div className={`mt-4 rounded-lg p-3 ${b.state === 'verified' ? 'bg-goodbg' : 'bg-missbg'}`}>
    <button className="flex min-h-11 w-full items-center justify-between gap-3 text-left" aria-expanded={open} onClick={() => setOpen(!open)}><span><b className={b.state === 'verified' ? 'text-good' : 'text-miss'}>{label}</b><span className="block text-sm">{v.rule}{v.order ? `; ${v.order}` : ''}</span></span><span className="shrink-0 text-sm font-semibold underline">{open ? 'Hide' : 'Sources'}</span></button>
    {open && <ul className="mt-2 space-y-2 border-t border-line pt-2 text-sm">{b.checks.map(c => <li key={c.url}><a className="text-link underline" href={c.url} target="_blank" rel="noopener noreferrer">{c.ref}</a>{c.date ? `, ${c.date}` : ''}</li>)}{v.note && <li>{v.note}</li>}</ul>}
  </div>;
}
function Place({ id, showNode }) {
  const s = placeOf(id); if (!s) return null;
  return <div className="mt-4 rounded-lg border-2 border-line p-4"><b>Where it sits in the tree</b><ol className="mt-1">{s.path.slice(-3).map((n, i, a) => <li key={n.id} style={{ paddingLeft: i * 14 }} className={i === a.length - 1 ? 'font-semibold' : 'text-soft'}>{n.title}</li>)}</ol>{showNode && <button className="mt-1 min-h-11 font-semibold text-link underline" onClick={() => showNode(s.node.id)}>Read this step</button>}</div>;
}
export function Breakdown({ q, options, picked, showNode }) {
  const right = options.find(o => o.correct);
  return <section aria-label="Explanation" className="mt-6">
    <p className={`font-display text-xl font-bold ${picked === right.id ? 'text-good' : 'text-miss'}`} role="status">{picked == null ? 'Not answered' : picked === right.id ? 'Right' : 'Not right'}. The answer is {L[options.indexOf(right)]}.</p>
    <div className="mt-3 rounded-lg bg-goodbg p-4"><h3 className="text-lg font-bold">Why this is right</h3><p className="mt-1">{right.lesson}</p><p className="mt-2 text-sm font-semibold">{right.ref}</p></div>
    <h3 className="mt-6 text-lg font-bold">Where the other three belong</h3>
    <ol className="mt-2 divide-y divide-line border-y border-line">{options.filter(o => !o.correct).map(o => <li key={o.id} className="grid gap-x-5 gap-y-1 py-4 sm:grid-cols-[11rem_1fr]"><div><span className="font-display text-lg font-bold">{o.text}</span>{picked === o.id && <span className="block text-sm font-semibold text-miss">Your answer</span>}</div><div><b>{o.belongsTo}</b><p className="mt-0.5">{o.lesson}</p><p className="mt-1 text-sm font-semibold text-soft">{o.ref}</p></div></li>)}</ol>
    {q.memoryTip && <p className="mt-4 rounded-lg bg-zone p-4"><b>To remember: </b>{q.memoryTip}</p>}
    <Place id={q.id} showNode={showNode} />
    <Badge q={q} />
  </section>;
}
function Option({ o, i, picked, reveal, onPick }) {
  const cls = reveal && o.correct ? 'border-good bg-goodbg' : reveal && picked === o.id ? 'border-miss bg-missbg' : picked === o.id ? 'border-link bg-zone' : 'border-line hover:border-link';
  return <button disabled={reveal} aria-pressed={picked === o.id} onClick={() => onPick(o.id)} className={`flex min-h-14 w-full items-center gap-3 rounded-lg border-2 px-4 py-2.5 text-left disabled:cursor-default ${cls}`}><b className="font-display text-lg">{L[i]}</b><span className="flex-1">{o.text}</span>{reveal && o.correct && <b className="text-sm">Correct</b>}{reveal && !o.correct && picked === o.id && <b className="text-sm">Your answer</b>}</button>;
}
const Mark = ({ q, state, setProgress }) => { const on = state.progress.bookmarks[q.id]?.on; return <button className="btn2" aria-pressed={!!on} onClick={() => setProgress(p => ({ ...p, bookmarks: { ...p.bookmarks, [q.id]: { on: !on, at: Date.now() } } }))}>{on ? 'Bookmarked' : 'Bookmark'}</button>; };

function Session({ session, state, setProgress, bank, name, end, showNode }) {
  const mock = session.mode === 'mock', { settings, progress } = state;
  const [list] = useState(() => {
    let p = bank;
    if (session.mode === 'topic') p = p.filter(q => q.topicId === session.topicId);
    if (session.mode === 'ids') p = session.ids.map(id => p.find(q => q.id === id)).filter(Boolean);
    if (session.mode === 'wrong') p = p.filter(q => progress.q[q.id]?.wrong);
    if (session.mode === 'saved') p = p.filter(q => progress.bookmarks[q.id]?.on);
    if (mock) p = p.filter(q => badge(q).state !== 'pending');
    if (session.mode !== 'ids') p = shuffle(p).sort((a, b) => mock ? 0 : (progress.q[a.id]?.n || 0) - (progress.q[b.id]?.n || 0));
    return p.slice(0, mock ? settings.mockQuestions : session.mode === 'ids' ? 60 : 25).map(q => ({ q, options: shuffle(q.options) }));
  });
  const [i, setI] = useState(0), [ans, setAns] = useState({}), [done, setDone] = useState(false), [ask, setAsk] = useState(false), [t0] = useState(Date.now), [tick, setTick] = useState(Date.now);
  const limit = settings.mockMinutes * 60, secs = Math.floor((tick - t0) / 1000), top = useRef(null), finished = useRef(false);
  const score = list.filter(({ q, options }) => options.find(o => o.id === ans[q.id])?.correct).length;
  const finish = () => {
    if (finished.current) return; finished.current = true;
    if (mock) setProgress(p => { let r = p; list.forEach(({ q, options }) => { if (ans[q.id]) r = record(r, q.id, !!options.find(o => o.id === ans[q.id])?.correct); }); return { ...r, mocks: [...r.mocks, { at: Date.now(), date: today(), score, total: list.length, secs: Math.min(secs, limit) }] }; });
    setDone(true); scrollTo(0, 0);
  };
  useEffect(() => { if (!mock || done) return; const t = setInterval(() => setTick(Date.now()), 1000); return () => clearInterval(t); }, [mock, done]);
  useEffect(() => { if (mock && !done && secs >= limit) finish(); });
  useEffect(() => { if (i) top.current?.focus(); }, [i]);
  if (!list.length) return <><p>There are no questions here yet.</p><button className="btn mt-4" onClick={end}>Back</button></>;
  if (done) return <section><h1 className="text-3xl font-bold">{score} right out of {list.length}</h1><p className="mt-2 text-soft">{score === list.length ? 'All correct.' : 'Open each question to read all four options. Wrong answers are kept in your mistakes list.'}</p>
    <div className="mt-4 flex gap-3"><button className="btn" onClick={end}>Finish</button></div>
    <div className="mt-6 divide-y divide-line border-y border-line">{list.map(({ q, options }, k) => { const ok = options.find(o => o.id === ans[q.id])?.correct; return <details key={q.id} className="py-1"><summary className="min-h-11 py-2.5"><b className={ok ? 'text-good' : 'text-miss'}>{ok ? 'Right' : ans[q.id] ? 'Wrong' : 'Skipped'}</b> {k + 1}. {q.question}</summary><div className="pb-4"><Breakdown q={q} options={options} picked={ans[q.id]} showNode={showNode} /></div></details>; })}</div></section>;
  const { q, options } = list[i], picked = ans[q.id], reveal = !mock && picked != null, last = i === list.length - 1, left = Math.max(0, limit - secs);
  const pick = id => { setAns(a => ({ ...a, [q.id]: id })); if (!mock) setProgress(p => record(p, q.id, !!options.find(o => o.id === id).correct)); };
  return <section className="mx-auto max-w-2xl">
    <div className="flex items-center justify-between gap-3 text-sm font-semibold"><span>Question {i + 1} of {list.length}</span>{mock ? <span className="font-display text-xl tabular-nums" role="timer">{Math.floor(left / 3600)}:{String(Math.floor(left / 60) % 60).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}</span> : <span className="text-soft">{name(q.topicId)}</span>}</div>
    <div className="mt-2 h-1.5 rounded bg-zone"><div className="h-1.5 rounded bg-link" style={{ width: (i + 1) / list.length * 100 + '%' }} /></div>
    <h1 ref={top} tabIndex={-1} className="mt-5 font-sans text-xl leading-snug font-semibold outline-none sm:text-2xl">{q.question}</h1>
    <div className="mt-5 grid gap-2.5">{options.map((o, k) => <Option key={o.id} o={o} i={k} picked={picked} reveal={reveal} onPick={pick} />)}</div>
    {reveal && <Breakdown q={q} options={options} picked={picked} />}
    <div className="mt-6 flex flex-wrap gap-3">
      {mock && i > 0 && <button className="btn2" onClick={() => setI(i - 1)}>Back</button>}
      {(mock || reveal) && !last && <button className="btn" onClick={() => { setI(i + 1); scrollTo(0, 0); }}>Next question</button>}
      {(mock || reveal) && last && !ask && <button className="btn" onClick={() => mock && Object.keys(ans).length < list.length ? setAsk(true) : finish()}>{mock ? 'Submit test' : 'See result'}</button>}
      {reveal && <Mark q={q} state={state} setProgress={setProgress} />}
      <button className="btn2" onClick={end}>Leave</button></div>
    {ask && <div role="alertdialog" aria-label="Submit test" className="mt-4 rounded-lg bg-zone p-4"><p>{list.length - Object.keys(ans).length} questions are not answered. Submit now?</p><div className="mt-3 flex gap-3"><button className="btn" onClick={finish}>Submit now</button><button className="btn2" onClick={() => setAsk(false)}>Keep going</button></div></div>}
  </section>;
}
export default function Practice(p) {
  const { session, setSession, bank, state, name, ranked, start } = p, pr = state.progress;
  const count = useMemo(() => { const m = {}; bank.forEach(q => { m[q.topicId] = (m[q.topicId] || 0) + 1; }); return m; }, [bank]);
  if (session) return <Session key={session.key} {...p} end={() => { setSession(null); scrollTo(0, 0); }} />;
  const wrong = bank.filter(q => pr.q[q.id]?.wrong).length, saved = bank.filter(q => pr.bookmarks[q.id]?.on).length, ready = Math.min(state.settings.mockQuestions, bank.filter(q => badge(q).state !== 'pending').length);
  const known = new Set(ranked.list.map(t => t.id)), extra = Object.keys(count).filter(k => !known.has(k));
  return <><h1 className="text-3xl font-bold">Practice</h1><p className="mt-2 text-soft">{bank.length} questions in the bank. New questions come first.</p>
    <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">{[['all', 'All topics', bank.length], ['wrong', 'Mistakes', wrong], ['saved', 'Bookmarks', saved], ['mock', 'Mock test', ready]].map(([m, l, n]) => <button key={m} disabled={!n} onClick={() => start({ mode: m })} className="rounded-lg bg-zone p-4 text-left hover:outline-2 hover:outline-link disabled:cursor-not-allowed disabled:opacity-60"><span className="font-display text-4xl font-bold">{n}</span><span className="mt-1 block font-semibold">{l}</span></button>)}</div>
    {ready < state.settings.mockQuestions && <p className="mt-3 text-soft">A full mock needs {state.settings.mockQuestions} double-checked questions. For now it uses the {ready} you have.</p>}
    <h2 className="mt-8 text-2xl font-bold">By topic</h2><ul className="mt-3 divide-y divide-line border-y border-line">{[...ranked.list.map(t => t.id), ...extra].map(id => <li key={id}><button disabled={!count[id]} onClick={() => start({ mode: 'topic', topicId: id })} className="flex min-h-12 w-full items-center justify-between gap-3 py-2 text-left disabled:cursor-default disabled:text-soft"><span className={count[id] ? 'font-semibold text-link underline' : ''}>{name(id)}</span><span className="shrink-0">{count[id] || 'No'} question{count[id] === 1 ? '' : 's'}</span></button></li>)}</ul>
    {pr.mocks.length > 0 && <><h2 className="mt-8 text-2xl font-bold">Mock test scores</h2><ul className="mt-3 divide-y divide-line border-y border-line">{[...pr.mocks].reverse().map(m => <li key={m.at} className="flex justify-between gap-3 py-3"><span>{nice(m.date)}</span><b>{m.score} of {m.total}</b><span>{Math.max(1, Math.round(m.secs / 60))} min</span></li>)}</ul></>}
  </>;
}
