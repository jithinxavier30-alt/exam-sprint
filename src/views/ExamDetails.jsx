import { useState } from 'react';
import { diff, isDate } from '../lib/dates.js';
export default function ExamDetails({ state, update, ranked }) {
  const { settings: s } = state, [f, setF] = useState(s), [msg, setMsg] = useState('');
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const save = e => { e.preventDefault(); const n = diff(f.start, f.examDate) + 1;
    if (!isDate(f.start) || !isDate(f.examDate) || n < 2 || n > 120) return setMsg('Choose an exam date that is 1 to 119 days after the start date.');
    const num = (k, a, b) => Math.min(b, Math.max(a, Number(f[k]) || a)), v = { ...f, name: f.name.trim() || 'My exam', weekdayHours: num('weekdayHours', .5, 14), weekendHours: num('weekendHours', .5, 14), mockMinutes: num('mockMinutes', 5, 300), mockQuestions: num('mockQuestions', 5, 200) };
    setF(v); update({ settings: v, replanFrom: null }); setMsg(`Saved. The plan now has ${n} days.`); };
  const field = (k, l, type = 'text', x = {}) => <label className="block"><span className="mb-1 block text-sm font-semibold">{l}</span><input id={'set-' + k} className="field" type={type} value={f[k]} onChange={set(k)} {...x} /></label>;
  return <>
    <h2 className="mt-9 text-2xl font-bold">Exam details</h2><form onSubmit={save} className="mt-3 grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">{field('name', 'Exam name')}</div>{field('start', 'Start date', 'date')}{field('examDate', 'Exam date', 'date')}
      {field('weekdayHours', 'Hours on a working day', 'number', { min: .5, max: 14, step: .5 })}{field('weekendHours', 'Hours on Saturday and Sunday', 'number', { min: .5, max: 14, step: .5 })}
      {field('mockMinutes', 'Mock test minutes', 'number', { min: 5, max: 300 })}{field('mockQuestions', 'Mock test questions', 'number', { min: 5, max: 200 })}
      <div className="sm:col-span-2"><button className="btn">Save and make plan</button>{msg && <p role="status" className="mt-2">{msg}</p>}</div></form>
    <p className="mt-4 text-sm text-soft">The plan covers {ranked.list.filter(t => t.kind !== 'daily').length} study topics and {ranked.list.filter(t => t.kind === 'daily').length} daily topics.</p></>;
}
