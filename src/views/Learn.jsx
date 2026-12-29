import { useEffect, useRef, useState } from 'react';
import { TREES, nodesOf, pathTo, questionsUnder, treeOfNode, nextNode } from '../lib/tree.js';
function Node({ n, ctx, depth = 0 }) {
  const { open, toggle, learned, learn, start, bank, focus } = ctx, on = open.has(n.id), done = learned[n.id], ref = useRef(null);
  const ids = questionsUnder(n).filter(id => bank.some(q => q.id === id)), split = n.children.length > 1;
  useEffect(() => { if (focus === n.id) ref.current?.scrollIntoView({ block: 'center' }); }, [focus]);
  // Only real splits are indented, so a long chain stays readable on a phone.
  return <li ref={ref} className="relative">
    {n.why && <p className="border-l-4 border-link py-2 pl-3 font-semibold text-link">{n.why}</p>}
    <div className={`rounded-lg border-2 ${on ? 'border-link' : 'border-line'} ${done ? 'bg-goodbg' : 'bg-paper'}`}>
      <button className="flex min-h-14 w-full items-center justify-between gap-3 px-4 py-2.5 text-left" aria-expanded={on} onClick={() => toggle(n.id)}><span><b className="block">{n.title}</b><span className="text-sm">{n.key}</span></span><span className="shrink-0 text-sm font-semibold text-link">{on ? 'Close' : done ? 'Learned' : 'Open'}</span></button>
      {on && <div className="px-4 pb-4"><p>{n.teach}</p><p className="mt-2 text-sm font-semibold text-soft">{n.ref}</p>
        <div className="mt-3 flex flex-wrap gap-2">{!done && <button className="btn" onClick={() => learn(n)}>{n.children.length ? 'Got it, what next?' : 'Got it'}</button>}{ids.length > 0 && <button className="btn2" onClick={() => start({ mode: 'ids', ids })}>Test {ids.length === 1 ? '1 question' : `${ids.length} questions`}</button>}</div></div>}
    </div>
    {(done || on) && n.children.length > 0 && <ul className={split ? 'mt-1 space-y-3 border-l-4 border-line pl-3 sm:pl-6' : 'mt-1'}>{n.children.map(c => <Node key={c.id} n={c} ctx={ctx} depth={depth + 1} />)}</ul>}
  </li>;
}
export default function Learn({ state, setProgress, bank, start, name, focus, plan, now, showNode }) {
  const today = plan.find(d => d.date === now)?.blocks.map(b => b.topicId) || [];
  const tree = treeOfNode(focus) || TREES.find(t => today.includes(t.topicId)) || TREES.find(t => nodesOf(t).some(n => !state.progress.learned?.[n.id])) || TREES[0], all = nodesOf(tree), learned = state.progress.learned || {}, n = all.filter(x => learned[x.id]).length;
  const [open, setOpen] = useState(() => new Set(focus ? pathTo(tree, focus).map(x => x.id) : [all.find(x => !learned[x.id])?.id || all[0].id]));
  const toggle = id => setOpen(s => { const r = new Set(s); r.has(id) ? r.delete(id) : r.add(id); return r; });
  const learn = x => { setProgress(p => ({ ...p, learned: { ...p.learned, [x.id]: Date.now() } })); setOpen(s => { const r = new Set(s); r.delete(x.id); const next = x.children[0] || all.find(y => y.id !== x.id && !learned[y.id]); if (next) r.add(next.id); return r; }); };
  const count = t => nodesOf(t).filter(x => learned[x.id]).length;
  return <>
    <label className="block font-semibold" htmlFor="topic">Topic</label>
    <select id="topic" className="mt-1 mb-5 min-h-12 w-full max-w-md rounded-md border-2 border-line bg-paper px-3 text-ink" value={tree.topicId} onChange={e => showNode(nextNode(TREES.find(t => t.topicId === e.target.value), learned))}>{TREES.map(t => <option key={t.topicId} value={t.topicId}>{name(t.topicId)}{today.includes(t.topicId) ? ' (today)' : ''}, {count(t)} of {nodesOf(t).length}</option>)}</select>
    <h1 className="text-3xl font-bold">{tree.title}</h1>
    <p className="mt-2 max-w-prose text-soft">Read one step and press "Got it". The blue line tells you why the next step comes. Each rule grows out of the one before it.</p>
    <div className="mt-4 flex items-center gap-3"><div className="h-3 flex-1 rounded-sm bg-zone"><div className="h-3 rounded-sm bg-brand" style={{ width: n / all.length * 100 + '%' }} /></div><b className="shrink-0">{n} of {all.length} steps</b></div>
    <div className="mt-3 flex flex-wrap gap-2"><button className="btn2" onClick={() => setOpen(new Set(all.map(x => x.id)))}>Open the full tree</button><button className="btn2" onClick={() => setOpen(new Set())}>Close all</button></div>
    <ul className="mt-5"><Node n={tree.root} ctx={{ open, toggle, learned, learn, start, bank, focus }} /></ul></>;
}
