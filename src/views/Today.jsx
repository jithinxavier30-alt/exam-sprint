import { diff, nice } from '../lib/dates.js';
import { TREES } from '../lib/tree.js';
import { streak, weak } from '../lib/progress.js';
const hrs = h => { const m = Math.max(5, Math.round(h * 60 / 5) * 5); return m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} h`; };
export function DayGrid({ plan, now, doneDays }) {
  return <ol className="grid grid-cols-8 gap-1.5 sm:grid-cols-12" aria-label="All days of the sprint">{plan.map(d => {
    const done = doneDays[d.date], cur = d.date === now, late = d.date < now && !done && d.type === 'study';
    return <li key={d.date} title={`Day ${d.day}, ${nice(d.date)}`} aria-label={`Day ${d.day}, ${nice(d.date)}, ${d.type}${done ? ', done' : late ? ', missed' : ''}`}
      className={`grid h-11 place-items-center rounded font-display text-base font-bold ${done ? 'bg-white text-[#1240e0]' : d.type === 'exam' ? 'bg-[#b8f5d0] text-[#10131f]' : d.type === 'mock' ? 'border-2 border-white' : late ? 'bg-white/15 line-through' : 'bg-white/15'} ${cur ? 'outline-3 outline-offset-2 outline-[#b8f5d0]' : ''}`}>{d.day}</li>; })}</ol>;
}
export default function Today({ state, plan, now, name, bank, start, toggleDay, missed, replan, go }) {
  const { settings, progress } = state, left = diff(now, settings.examDate), before = diff(now, settings.start);
  const day = plan.find(d => d.date === (before > 0 ? settings.start : now)), n = progress.daily[now]?.n || 0, wrong = bank.filter(q => progress.q[q.id]?.wrong), poor = weak(progress, bank);
  const first = day?.blocks[0]?.topicId, has = id => bank.filter(q => q.topicId === id).length;
  if (!plan.length) return <p>Set a start date and an exam date in <button className="font-semibold text-link underline" onClick={() => go('plan')}>Plan</button>.</p>;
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
        <ul className="mt-3 divide-y divide-line border-y border-line">
          {day.type === 'exam' && <li className="py-3">Carry the call letter printout, photo ID and all original documents. Reach early and read the instructions first.</li>}
          {day.type === 'mock' && <><li className="flex justify-between gap-3 py-3"><span>Full mock test</span><b>{hrs(settings.mockMinutes / 60)}</b></li><li className="py-3">Go through every wrong answer</li></>}
          {day.blocks.map(b => <li key={b.topicId} className="flex items-start justify-between gap-3 py-3"><span>Learn: <b>{name(b.topicId)}</b></span><b className="shrink-0">{hrs(b.hours)}</b></li>)}
          {day.type === 'study' && <li className="flex justify-between gap-3 py-3"><span>MCQs on today's topic</span><b>{hrs(day.hours * .25)}</b></li>}
          {day.dailyTopic && <li className="flex justify-between gap-3 py-3"><span>Daily practice: <b>{name(day.dailyTopic)}</b></span><b className="shrink-0">{hrs(Math.min(1, day.hours * .25))}</b></li>}
        </ul>
        <div className="mt-4 flex flex-wrap gap-3">
          {day.type === 'study' && TREES.some(t => day.blocks.some(b => b.topicId === t.topicId)) && <button className="btn" onClick={() => go('learn')}>Learn with the tree</button>}
          {day.type === 'mock' ? <button className="btn" onClick={() => start({ mode: 'mock' })}>Start mock test</button> : day.type === 'study' && <button className="btn2" onClick={() => start(has(first) ? { mode: 'topic', topicId: first } : { mode: 'all' })}>Start today's MCQs</button>}
          {before <= 0 && day.type !== 'exam' && <button className="btn2" aria-pressed={!!progress.doneDays[day.date]} onClick={() => toggleDay(day.date)}>{progress.doneDays[day.date] ? 'Day done. Undo' : 'Mark day as done'}</button>}
        </div>
        {day.type === 'study' && first && !has(first) && <p className="mt-3 text-soft">There are no questions on {name(first)} yet. Add them in Bank. Until then, practice uses all topics.</p>}
      </section>
      <section className="space-y-5">
        <div className="rounded-lg bg-zone p-4"><h3 className="text-lg font-bold">Your practice</h3><p className="mt-1">{n ? `${n} questions today, ${progress.daily[now].ok} right.` : 'No questions answered today.'}</p>
          {wrong.length > 0 && <button className="btn2 mt-3" onClick={() => start({ mode: 'wrong' })}>Revise {wrong.length} wrong {wrong.length === 1 ? 'answer' : 'answers'}</button>}</div>
        <div className="rounded-lg bg-zone p-4"><h3 className="text-lg font-bold">Weak areas</h3>{poor.length ? <ul className="mt-2 space-y-3">{poor.slice(0, 4).map(w => <li key={w.id}><button className="w-full text-left" onClick={() => start({ mode: 'topic', topicId: w.id })}><span className="flex justify-between gap-2"><span className="font-semibold text-link underline">{name(w.id)}</span><b>{w.pct}%</b></span><span className="mt-1 block h-2 rounded bg-line"><span className="block h-2 rounded bg-miss" style={{ width: Math.max(2, w.pct) + '%' }} /></span></button></li>)}</ul> : <p className="mt-1">Topics below 70% right will show here after three answers.</p>}</div>
      </section></div>}
  </>;
}
