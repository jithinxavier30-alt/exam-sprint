import { nice } from './dates.js';
import { byTopic, streak } from './progress.js';
import { TREES, nodesOf } from './tree.js';
const dot = s => s.replace(/\.$/, '');
const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '-';
// Plain text, so it can be pasted in a chat for analysis. It has study data only, no name or email.
export function makeReport({ state, bank, plan, name, now }) {
  const p = state.progress, left = Math.max(0, Math.round((new Date(state.settings.examDate) - new Date(now)) / 864e5)), T = byTopic(p, bank), find = Object.fromEntries(bank.map(q => [q.id, q]));
  const tot = Object.values(p.q).reduce((a, x) => ({ n: a.n + x.n, ok: a.ok + x.ok }), { n: 0, ok: 0 }), L = [];
  L.push('EXAM SPRINT REPORT', `Exam: ${state.settings.name}, ${state.settings.examDate}`, `Report date: ${now}. Days left: ${left}. Streak: ${streak(p, now)} days`, `Questions answered: ${tot.n}. Right: ${tot.ok} (${pct(tot.ok, tot.n)})`, '');
  L.push('PLAN'); plan.filter(d => d.date <= now).forEach(d => { const x = p.daily[d.date]; L.push(`Day ${d.day}, ${nice(d.date)}: ${d.type === 'study' ? d.blocks.map(b => name(b.topicId)).join(', ') : d.type}. ${p.doneDays[d.date] ? 'Done' : 'Not ticked'}. Answered ${x?.n || 0}, right ${x?.ok || 0}. Daily mix ${x?.mix ? 'done' : 'not done'}`); });
  L.push('', 'TREE LESSONS'); TREES.forEach(t => { const a = nodesOf(t); L.push(`${name(t.topicId)}: ${a.filter(n => p.learned?.[n.id]).length} of ${a.length} steps`); });
  L.push('', 'TOPICS (answered, right, average seconds)'); Object.entries(T).sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n).forEach(([id, s]) => { const r = bank.filter(q => q.topicId === id && p.q[q.id]?.ms), ms = r.reduce((a, q) => a + p.q[q.id].ms, 0); L.push(`${name(id)}: ${s.n}, ${s.ok} (${pct(s.ok, s.n)}), ${r.length ? Math.round(ms / r.length / 1000) : '-'} s`); });
  if (p.mocks.length) { L.push('', 'MOCK TESTS'); p.mocks.forEach(m => L.push(`${m.date}: ${m.score} of ${m.total}, ${Math.round(m.secs / 60)} min${m.topics ? '. ' + Object.entries(m.topics).map(([k, v]) => `${name(k)} ${v.ok}/${v.n}`).join('; ') : ''}`)); }
  const W = Object.entries(p.q).filter(([id, x]) => x.wrong && find[id]).sort((a, b) => (b[1].n - b[1].ok) - (a[1].n - a[1].ok));
  L.push('', `WRONG ANSWERS STILL TO FIX: ${W.length}${W.length > 60 ? ' (worst 60 shown)' : ''}`);
  W.slice(0, 60).forEach(([id, x], i) => { const q = find[id], pick = q.options.find(o => o.id === x.pick); L.push(`${i + 1}. [${name(q.topicId)}] ${q.question.replace(/\s+/g, ' ').slice(0, 170)}`, `   My answer: ${pick ? dot(pick.text) : '-'}. Right: ${dot(q.options.find(o => o.correct).text)}. Wrong ${x.n - x.ok} of ${x.n} times`); });
  L.push('', 'Please analyse this: weak topics, repeated mistakes, speed, and what to study in the next days.');
  return L.join('\n');
}
