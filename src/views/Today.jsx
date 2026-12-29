import { diff, nice } from '../lib/dates.js';
import { TREES, nodesOf, nextNode } from '../lib/tree.js';
import { MIX_TOTAL } from '../lib/general.js';
import { streak, weak } from '../lib/progress.js';
const hrs = h => { const m = Math.max(5, Math.round(h * 60 / 5) * 5); return m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} h`; };
function Task({ title, note, done, label, go }) {
  return <li className="flex items-center justify-between gap-3 py-3"><div><b>{title}</b><div className="text-sm text-soft">{note}</div></div>{done ? <button className="min-h-11 shrink-0 px-3 font-semibold text-good" onClick={go || undefined}>Done</button> : go ? <button className="btn shrink-0" onClick={go}>{label}</button> : null}</li>;
}
export function DayGrid({ plan, now, doneDays }) {
  return <ol className="grid grid-cols-8 gap-1.5 sm:grid-cols-12" aria-label="All days of the sprint">{plan.map(d => {
    const done = doneDays[d.date], cur = d.date === now, late = d.date < now && !done && d.type === 'study';
    return <li key={d.date} title={`Day ${d.day}, ${nice(d.date)}`} aria-label={`Day ${d.day}, ${nice(d.date)}, ${d.type}${done ? ', done' : late ? ', missed' : ''}`}
      className={`grid h-11 place-items-center rounded font-display text-base font-bold ${done ? 'bg-white text-[#1240e0]' : d.type === 'exam' ? 'bg-[#b8f5d0] text-[#10131f]' : d.type === 'mock' ? 'border-2 border-white' : late ? 'bg-white/15 line-through' : 'bg-white/15'} ${cur ? 'outline-3 outline-offset-2 outline-[#b8f5d0]' : ''}`}>{d.day}</li>; })}</ol>;
}
export default function Today({ state, plan, now, name, bank, start, toggleDay, missed, replan, go, showNode }) {
  const { settings, progress } = state, left = diff(now, settings.examDate), before = diff(now, settings.start);
  const day = plan.find(d => d.date === (before > 0 ? settings.start : now)), n = progress.daily[now]?.n || 0, wrong = bank.filter(q => progress.q[q.id]?.wrong), poor = weak(progress, bank);
  const has = id => bank.filter(q => q.topicId === id).length;
  if (!plan.length) return <p>The exam dates are not set yet.</p>;
  return <>
    <section className="-mx-4 -mt-6 bg-brand px-4 pt-4 pb-7 text-onbrand sm:mx-0 sm:mt-0 sm:rounded-lg sm:p-7">
      <div className="mb-5 flex items-end justify-between gap-4"><h1 className="flex items-end gap-3"><span className="text-7xl leading-[.85] font-bold sm:text-8xl">{Math.max(0, left)}</span><span className="text-xl leading-tight">{left > 0 ? <>{left === 1 ? 'day' : 'days'} to the exam<br />on {nice(settings.examDate)}</> : left === 0 ? 'Exam today' : 'The exam is over'}</span></h1>
        <div className="text-right"><div className="font-display text-3xl font-bold">{streak(progress, now)}</div><div className="text-sm">day streak</div></div></div>
      <DayGrid plan={plan} now={now} doneDays={progress.doneDays} />
      <p className="mt-3 text-sm">Filled white: done. White border: mock test. Mint: exam day. Struck out: missed.</p>
    </section>
    {missed.length > 0 && <section className="mt-5 rounded-lg bg-missbg p-4"><p className="font-semibold text-miss">{missed.length} study {missed.length === 1 ? 'day is' : 'days are'} not ticked.</p><p className="mt-1">The unfinished topics can be spread over the days that are left.</p><button className="btn mt-3" onClick={replan}>Plan again from today</button></section>}
    {day && <div className="mt-7 grid gap-7 md:grid-cols-[3fr_2fr]">
      <section><h2 className="text-2xl font-bold">{before > 0 ? `Day 1 starts on ${nice(day.date)}` : `Day ${day.day}: ${day.type === 'exam' ? 'exam day' : day.type === 'mock' ? 'mock test and revision' : 'study plan'}`}</h2>
        {day.type === 'exam' ? <p className="mt-3 rounded-lg bg-zone p-4">Carry the call letter printout, photo ID and all original documents. Reach early and read the instructions first.</p> : <ol className="mt-3 divide-y divide-line border-y border-line">
          {day.type === 'mock' && <Task title="Full mock test" note={hrs(settings.mockMinutes / 60)} done={progress.mocks.some(m => m.date === now)} label="Start" go={() => start({ mode: 'mock' })} />}
          {day.blocks.map(b => { const t = TREES.find(t => t.topicId === b.topicId), a = t ? nodesOf(t) : []; return <Task key={b.topicId} title={`Learn: ${name(b.topicId)}`} note={t ? hrs(b.hours) : `${hrs(b.hours)}. The lesson is being prepared`} done={t && a.every(n => progress.learned?.[n.id])} label={a.some(n => progress.learned?.[n.id]) ? 'Continue' : 'Learn'} go={t && (() => showNode(nextNode(t, progress.learned)))} />; })}
          {day.type === 'study' && day.blocks.filter(b => has(b.topicId)).map(b => <Task key={'q' + b.topicId} title={`MCQs: ${name(b.topicId)}`} note={hrs(day.hours * .25)} label="Start" go={() => start({ mode: 'topic', topicId: b.topicId })} />)}
          <Task title="Daily mix" note={`${MIX_TOTAL} questions: English, maths, reasoning, GK, current affairs`} done={progress.daily[now]?.mix} label="Start" go={bank.some(q => q.general) && (() => start({ mode: 'mix' }))} />
          {wrong.length > 0 && <Task title="Revise my mistakes" note={`${wrong.length} to fix`} label="Start" go={() => start({ mode: 'wrong' })} />}
        </ol>}
        {before <= 0 && day.type !== 'exam' && <button className="btn2 mt-4" aria-pressed={!!progress.doneDays[day.date]} onClick={() => toggleDay(day.date)}>{progress.doneDays[day.date] ? 'Day done. Undo' : 'Mark day as done'}</button>}
      </section>
      <section className="space-y-5">
        <div className="rounded-lg bg-zone p-4"><h3 className="text-lg font-bold">Your practice</h3><p className="mt-1">{n ? `${n} questions today, ${progress.daily[now].ok} right.` : 'No questions answered today.'}</p></div>
        <div className="rounded-lg bg-zone p-4"><h3 className="text-lg font-bold">Weak areas</h3>{poor.length ? <ul className="mt-2 space-y-3">{poor.slice(0, 4).map(w => <li key={w.id}><button className="w-full text-left" onClick={() => start({ mode: 'topic', topicId: w.id })}><span className="flex justify-between gap-2"><span className="font-semibold text-link underline">{name(w.id)}</span><b>{w.pct}%</b></span><span className="mt-1 block h-2 rounded bg-line"><span className="block h-2 rounded bg-miss" style={{ width: Math.max(2, w.pct) + '%' }} /></span></button></li>)}</ul> : <p className="mt-1">Topics below 70% right will show here after three answers.</p>}</div>
      </section></div>}
  </>;
}
