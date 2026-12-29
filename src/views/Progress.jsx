import { useMemo, useState } from 'react';
import { byTopic, streak } from '../lib/progress.js';
import { makeReport } from '../lib/report.js';
import { nice } from '../lib/dates.js';
import Sync from './Sync.jsx';
export default function Progress(p) {
  const { state, bank, name, now, cloud, start } = p, pr = state.progress, [msg, setMsg] = useState(''), text = useMemo(() => makeReport(p), [state, bank.length, now]);
  const T = Object.entries(byTopic(pr, bank)).sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n), tot = Object.values(pr.q).reduce((a, x) => ({ n: a.n + x.n, ok: a.ok + x.ok }), { n: 0, ok: 0 });
  const copy = async () => { try { await navigator.clipboard.writeText(text); setMsg('Report copied. Paste it in a chat.'); } catch { setMsg('Copying was blocked. Open the report below and copy it by hand.'); } };
  const share = async () => { if (!navigator.share) return copy(); try { await navigator.share({ title: 'Exam sprint report', text }); setMsg(''); } catch (e) { if (e.name !== 'AbortError') copy(); } };
  return <><h1 className="text-3xl font-bold">My progress</h1>
    <div className="mt-5 grid grid-cols-3 gap-3">{[[tot.n, 'answered'], [tot.n ? Math.round(tot.ok / tot.n * 100) + '%' : '-', 'right'], [streak(pr, now), 'day streak']].map(([n, l]) => <div key={l} className="rounded-lg bg-zone p-4"><div className="font-display text-3xl font-bold">{n}</div><div>{l}</div></div>)}</div>
    <section className="mt-7 rounded-lg bg-brand p-5 text-onbrand"><h2 className="text-2xl font-bold">Share my report</h2><p className="mt-1">It has your scores, weak topics and wrong answers. Nothing is sent until you share it.</p><div className="mt-4 flex flex-wrap gap-3"><button className="min-h-11 rounded-md bg-white px-5 font-semibold text-[#1240e0]" onClick={share}>Share</button><button className="min-h-11 rounded-md border-2 border-white px-5 font-semibold" onClick={copy}>Copy</button></div>{msg && <p role="status" className="mt-3 font-semibold">{msg}</p>}</section>
    <details className="mt-3"><summary className="min-h-11 py-2.5 font-semibold text-link">See the report first</summary><pre className="overflow-x-auto rounded-lg bg-zone p-4 text-sm whitespace-pre-wrap">{text}</pre></details>
    <h2 className="mt-7 text-2xl font-bold">Topics, weakest first</h2>{T.length ? <ul className="mt-3 space-y-3">{T.map(([id, s]) => <li key={id}><button className="w-full text-left" onClick={() => start({ mode: 'topic', topicId: id })}><span className="flex justify-between gap-3"><span className="font-semibold text-link underline">{name(id)}</span><b className="shrink-0">{s.ok} of {s.n}</b></span><span className="mt-1 block h-3 rounded-sm bg-zone"><span className={`block h-3 rounded-sm ${s.ok / s.n < .7 ? 'bg-miss' : 'bg-brand'}`} style={{ width: Math.max(2, s.ok / s.n * 100) + '%' }} /></span></button></li>)}</ul> : <p className="mt-2">Answer some questions and your topics will show here.</p>}
    {pr.mocks.length > 0 && <><h2 className="mt-8 text-2xl font-bold">Mock test scores</h2><ul className="mt-3 divide-y divide-line border-y border-line">{[...pr.mocks].reverse().map(m => <li key={m.at} className="flex justify-between gap-3 py-3"><span>{nice(m.date)}</span><b>{m.score} of {m.total}</b><span>{Math.max(1, Math.round(m.secs / 60))} min</span></li>)}</ul></>}
    <Sync cloud={cloud} /></>;
}
