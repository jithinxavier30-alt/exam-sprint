import { addDays, diff, isWeekend } from './dates.js';
// High-weight topics come first. The last day is the exam, the days before it are for mock tests.
// "lead" is a topic to teach first, because its lesson is ready. The rest follow by weightage.
export function makePlan({ start, examDate, weekdayHours = 2, weekendHours = 5 }, ranked, doneTopics = [], lead = null) {
  const n = diff(start, examDate) + 1;
  if (!(n >= 1 && n <= 366)) return [];
  const days = Array.from({ length: n }, (_, i) => { const date = addDays(start, i), weekend = isWeekend(date); return { day: i + 1, date, weekend, hours: weekend ? weekendHours : weekdayHours, type: 'study', blocks: [] }; });
  days[n - 1].type = 'exam'; days[n - 1].hours = 0;
  const mocks = n >= 10 ? Math.max(2, Math.round(n * 0.15)) : n >= 4 ? 1 : 0;
  for (let i = n - 1 - mocks; i < n - 1; i++) days[i].type = 'mock';
  const study = days.filter(d => d.type === 'study'), daily = ranked.filter(t => t.kind === 'daily');
  let topics = ranked.filter(t => t.kind !== 'daily' && !doneTopics.includes(t.id));
  if (lead) topics = [...topics.filter(t => t.id === lead), ...topics.filter(t => t.id !== lead)];
  const general = d => daily.length ? Math.min(1, d.hours * .25) : 0;
  const room = d => Math.max(.25, d.hours - general(d) - d.hours * .25); // a quarter of the time is for MCQs
  const total = study.reduce((a, d) => a + room(d), 0), sum = topics.reduce((a, t) => a + t.weight, 0) || 1;
  const queue = topics.map(t => ({ id: t.id, left: t.weight / sum * total })); let q = 0;
  study.forEach((d, i) => {
    let free = room(d);
    while (free > .01 && q < queue.length) {
      const t = queue[q], use = Math.min(free, t.left);
      // Under 15 minutes left: give it to the day's main topic, do not open a new one.
      if (d.blocks.length && use < .25) { d.blocks[0].hours += free; if (t.left <= use + .01) { t.left = 0; if (d.blocks.some(b => b.topicId === t.id) || t.seen) q++; else t.left = use; } break; }
      d.blocks.push({ topicId: t.id, hours: use }); t.seen = true; free -= use; t.left -= use;
      if (t.left < .1) q++;
    }
    if (i === study.length - 1) queue.filter(t => !t.seen).forEach(t => d.blocks.push({ topicId: t.id, hours: .5 }));
    if (daily.length) d.dailyTopic = daily[i % daily.length].id;
  });
  days.filter(d => d.type === 'mock').forEach((d, i) => { if (daily.length) d.dailyTopic = daily[i % daily.length].id; });
  return days;
}
// A topic is finished when every past or present day that holds it is ticked, and no later day still has it.
export function finishedTopics(plan, doneDays) {
  const by = {}; plan.forEach(d => d.blocks.forEach(b => { (by[b.topicId] ||= []).push(!!doneDays[d.date]); }));
  return Object.keys(by).filter(k => by[k].every(Boolean));
}
