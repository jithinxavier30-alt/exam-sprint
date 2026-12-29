import { nice } from '../lib/dates.js';
export default function Plan({ state, plan, now, name, toggleDay, replan }) {
  const { settings: s, progress: p } = state;
  return <><h1 className="text-3xl font-bold">{plan.length}-day plan</h1><p className="mt-2 max-w-prose text-soft">It starts with GFR and purchase, because that lesson is ready. After that, topics with more weightage come first. More weightage also means more time. The last {plan.filter(d => d.type === 'mock').length} days before the exam are only for mock tests and mistakes.</p>
    <ol className="mt-5 divide-y divide-line border-y border-line">{plan.map(d => <li key={d.date} className={`grid grid-cols-[3.25rem_1fr_auto] items-center gap-3 py-3 ${d.date === now ? '-mx-3 rounded bg-zone px-3' : ''}`}>
      <div className="text-center"><div className="font-display text-2xl leading-none font-bold">{d.day}</div><div className="mt-1 text-[13px]">{nice(d.date)}</div></div>
      <div><div className="font-semibold">{d.type === 'exam' ? 'Exam day' : d.type === 'mock' ? 'Mock test and revision' : d.blocks.map(b => name(b.topicId)).join('; ') || 'Revision'}</div>{d.type !== 'exam' && <div className="text-sm text-soft">{d.hours} hours, with the daily mix{d.date < now && !p.doneDays[d.date] ? '. Not ticked' : ''}</div>}</div>
      {d.type !== 'exam' && <label className="tap grid size-11 place-items-center"><span className="sr-only">Day {d.day} done</span><input type="checkbox" className="size-6 accent-[#1240e0]" checked={!!p.doneDays[d.date]} disabled={d.date > now} onChange={() => toggleDay(d.date)} /></label>}</li>)}</ol>
    {now > s.start && now < s.examDate && <button className="btn2 mt-4" onClick={replan}>Plan again from today</button>}</>;
}
