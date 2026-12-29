import { useState } from 'react';
import { diff, isDate, nice } from '../lib/dates.js';
export default function Plan({ state, update, plan, now, name, toggleDay, replan, ranked, go }) {
  const { settings: s, progress: p } = state, [f, setF] = useState(s), [msg, setMsg] = useState('');
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const save = e => { e.preventDefault(); const n = diff(f.start, f.examDate) + 1;
    if (!isDate(f.start) || !isDate(f.examDate) || n < 2 || n > 120) return setMsg('Choose an exam date that is 1 to 119 days after the start date.');
    const num = (k, a, b) => Math.min(b, Math.max(a, Number(f[k]) || a)), v = { ...f, name: f.name.trim() || 'My exam', weekdayHours: num('weekdayHours', .5, 14), weekendHours: num('weekendHours', .5, 14), mockMinutes: num('mockMinutes', 5, 300), mockQuestions: num('mockQuestions', 5, 200) };
    setF(v); update({ settings: v, replanFrom: null }); setMsg(`Saved. The plan now has ${n} days.`); };
  const field = (k, l, type = 'text', x = {}) => <label className="block"><span className="mb-1 block text-sm font-semibold">{l}</span><input id={'set-' + k} className="field" type={type} value={f[k]} onChange={set(k)} {...x} /></label>;
  return <><h1 className="text-3xl font-bold">{plan.length}-day plan</h1><p className="mt-2 max-w-prose text-soft">It starts with GFR and purchase, because that lesson is ready. After that, topics with more weightage come first. More weightage also means more time. The last {plan.filter(d => d.type === 'mock').length} days before the exam are only for mock tests and mistakes.</p><button className="mt-1 min-h-11 font-semibold text-link underline" onClick={() => go('weightage')}>See topic weightage</button>
    <ol className="mt-5 divide-y divide-line border-y border-line">{plan.map(d => <li key={d.date} className={`grid grid-cols-[3.25rem_1fr_auto] items-center gap-3 py-3 ${d.date === now ? '-mx-3 rounded bg-zone px-3' : ''}`}>
      <div className="text-center"><div className="font-display text-2xl leading-none font-bold">{d.day}</div><div className="mt-1 text-[13px]">{nice(d.date)}</div></div>
      <div><div className="font-semibold">{d.type === 'exam' ? 'Exam day' : d.type === 'mock' ? 'Mock test and revision' : d.blocks.map(b => name(b.topicId)).join('; ') || 'Revision'}</div>{d.type !== 'exam' && <div className="text-sm text-soft">{d.hours} hours{d.dailyTopic ? `, with ${name(d.dailyTopic)}` : ''}{d.date < now && !p.doneDays[d.date] ? '. Not ticked' : ''}</div>}</div>
      {d.type !== 'exam' && <label className="tap grid size-11 place-items-center"><span className="sr-only">Day {d.day} done</span><input type="checkbox" className="size-6 accent-[#1240e0]" checked={!!p.doneDays[d.date]} disabled={d.date > now} onChange={() => toggleDay(d.date)} /></label>}</li>)}</ol>
    {now > s.start && now < s.examDate && <button className="btn2 mt-4" onClick={replan}>Plan again from today</button>}
    <h2 className="mt-9 text-2xl font-bold">Exam details</h2><form onSubmit={save} className="mt-3 grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">{field('name', 'Exam name')}</div>{field('start', 'Start date', 'date')}{field('examDate', 'Exam date', 'date')}
      {field('weekdayHours', 'Hours on a working day', 'number', { min: .5, max: 14, step: .5 })}{field('weekendHours', 'Hours on Saturday and Sunday', 'number', { min: .5, max: 14, step: .5 })}
      {field('mockMinutes', 'Mock test minutes', 'number', { min: 5, max: 300 })}{field('mockQuestions', 'Mock test questions', 'number', { min: 5, max: 200 })}
      <div className="sm:col-span-2"><button className="btn">Save and make plan</button>{msg && <p role="status" className="mt-2">{msg}</p>}</div></form>
    <p className="mt-4 text-sm text-soft">The plan covers {ranked.list.filter(t => t.kind !== 'daily').length} study topics and {ranked.list.filter(t => t.kind === 'daily').length} daily topics.</p></>;
}
