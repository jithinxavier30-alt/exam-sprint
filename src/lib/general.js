// English, maths, reasoning, GK and current affairs come from the Typing Journey question packs.
const TOPIC = { en_grammar: 'english', en_rare: 'english', en_idiom: 'english', en_oneword: 'english', en_spell: 'english', en_usage: 'english', en_sentence: 'english', en_vocab: 'english',
  ma_arith: 'aptitude', ma_reason: 'reasoning', polity: 'gk', history: 'gk', geography: 'gk', science: 'gk', economy: 'gk', culture: 'gk', misc: 'gk', currentaffairs: 'gk', cyber: 'egov' };
// Kerala High Court, court procedure, new criminal laws and Kerala GK are not in this syllabus.
const SKIP = /high court|\bBNSS?\b|\bBSA\b|bharatiya (nyaya|nagarik|sakshya)/i;
export const wanted = q => !!TOPIC[q.t] && !q.paperOnly && Array.isArray(q.o) && q.o.length === 4 && Array.isArray(q.ex) && q.ex.length === 4 && q.ex.every(x => typeof x === 'string' && x.trim()) && q.o[q.a] !== undefined
  && new Set(q.o.map(x => String(x).trim())).size === 4 && !(TOPIC[q.t] === 'gk' && SKIP.test(q.q + ' ' + q.o.join(' ')));
export const slim = ({ id, t, q, o, a, ex, tip, rep }) => ({ id, t, q, o, a, ex, tip, ...(rep ? { rep } : {}) });
// Options that speak about each other ("both A and B") or that are only letters must stay in order.
const fixed = q => q.o.some(x => /\babove\b|\bboth\b|\bnone\b|\bneither\b|\bonly [A-D1-4]\b/i.test(x) || /^\(?[A-D]\)?$/.test(String(x).trim())) || /\(A\).*\(B\)/s.test(q.q);
export const convert = (q, date = '') => ({ id: 'g-' + q.id, topicId: TOPIC[q.t], sub: q.t === 'currentaffairs' ? 'current' : null, general: true, keepOrder: fixed(q), rep: q.rep || 0, date, question: q.q, memoryTip: q.tip,
  options: q.o.map((text, i) => ({ id: 'abcd'[i], text: String(text), correct: i === q.a, lesson: q.ex[i].replace(/^correct[!.:]?\s*/i, '') || 'This is the right answer.' })) });
const MIX = [['english', 12], ['aptitude', 8], ['reasoning', 4], ['gk', 3], ['current', 3]];
export const MIX_TOTAL = MIX.reduce((a, m) => a + m[1], 0);
const kind = q => q.sub || q.topicId;
export function dailyMix(bank, progress, shuffle) {
  return MIX.flatMap(([k, n]) => shuffle(bank.filter(q => q.general && kind(q) === k)).sort((a, b) => (progress.q[a.id]?.n || 0) - (progress.q[b.id]?.n || 0) || (k === 'current' ? b.date.localeCompare(a.date) : b.rep - a.rep)).slice(0, n));
}
// A mock test follows the weightage. A topic with too few questions gives its share to the others.
export function mockSet(pool, ranked, total, shuffle) {
  const left = {}; ranked.forEach(t => { left[t.id] = shuffle(pool.filter(q => q.topicId === t.id)); });
  const out = []; let live = ranked.filter(t => left[t.id].length);
  while (out.length < total && live.length) {
    const need = total - out.length, sum = live.reduce((a, t) => a + t.weight, 0);
    for (const t of live) { const take = Math.min(left[t.id].length, Math.max(1, Math.floor(need * t.weight / sum)), total - out.length); out.push(...left[t.id].splice(0, take)); }
    live = live.filter(t => left[t.id].length);
  }
  return out;
}
export async function loadGeneral(onPart) {
  const get = async u => (await fetch(u, { cache: 'no-cache' })).json();
  const base = await get('./general/base.json'); onPart(base.questions.map(q => convert(q, q.d || base.upTo)));
  if (!location.hostname.endsWith('.github.io')) return;
  const { packs } = await get('/annie-typing/packs/index.json');
  for (const p of packs.filter(p => p.date > base.upTo && ['daily', 'weekly', 'current'].includes(p.kind))) {
    try { onPart((await get('/annie-typing/packs/' + p.file)).questions.filter(wanted).map(q => convert(q, p.date))); } catch { /* skip one bad pack */ }
  }
}
