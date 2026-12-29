const PRIOR_STRENGTH = 300; // her own syllabus still counts, like 300 questions, because it lists topics other institutes did not ask
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// A paper for the same post counts double.
const recency = y => 1 + Math.max(0, y - 2015) * 0.1; // 2015 counts 1.0, 2026 counts 2.1

export function splitQuestions(t) {
  const parts = ('\n' + t.replace(/\r/g, '')).split(/\n\s*(?:Q(?:uestion)?\.?\s*(?:No\.?\s*)?)?\d{1,3}\s*[.):]\s+/i).slice(1);
  return parts.map(s => s.replace(/\s+/g, ' ').trim()).filter(s => s.length > 15);
}
export function matchTopic(q, topics) {
  const s = q.toLowerCase(); let best = null, top = 0;
  for (const t of topics) {
    let n = 0;
    for (const k of t.keywords) if (new RegExp(`(^|[^a-z0-9])${esc(k.toLowerCase())}(s|es)?([^a-z0-9]|$)`).test(s)) n += 1 + k.length / 12;
    if (n > top) { top = n; best = t.id; }
  }
  return best;
}
const tally = (qs, re, norm = x => x) => qs.reduce((m, q) => { new Set([...q.matchAll(re)].map(x => norm(x[0]))).forEach(k => { m[k] = (m[k] || 0) + 1; }); return m; }, {});

// Only counts are kept, never the paper's own text.
export function analysePaper(raw, year, name, topics) {
  if (year < 2015) throw new Error('Use papers from 2015 onwards.');
  const qs = splitQuestions(raw);
  if (!qs.length) throw new Error('No numbered questions found. Each question should start with a number, like "1." or "Q.1".');
  const counts = {}; let unmatched = 0;
  qs.forEach(q => { const id = matchTopic(q, topics); if (id) counts[id] = (counts[id] || 0) + 1; else unmatched++; });
  return {
    id: `${year}-${Date.now()}`, year, name: name || `Paper ${year}`, total: qs.length, unmatched, counts,
    rules: tally(qs, /\b(?:rule|section)\s+\d+[a-z]?(?:\s*\(\w+\))?/gi, x => x.toLowerCase().replace(/\s+/g, ' ').replace(/^./, c => c.toUpperCase())),
    limits: tally(qs, /(?:₹|rs\.?|rupees)\s*[\d,.]+\s*(?:lakhs?|crores?|thousand)?|\b\d+\s*(?:days|hours|months|years|%|per\s?cent)/gi, x => x.toLowerCase().replace(/\s+/g, ' ').trim()),
    powers: qs.filter(q => /delegation|competent authority|powers? of|sanctioning authority/i.test(q)).length,
  };
}
export function weights(topics, papers) {
  const sum = topics.reduce((a, t) => a + (t.prior || 1), 0), score = {}; let evidence = 0;
  topics.forEach(t => { score[t.id] = (t.prior || 1) / sum * PRIOR_STRENGTH; });
  papers.forEach(p => Object.entries(p.counts).forEach(([id, n]) => { if (id in score) { score[id] += n * recency(p.year) * (p.samePost ? 2 : 1); evidence += n; } }));
  const all = Object.values(score).reduce((a, b) => a + b, 0);
  return { evidence, list: topics.map(t => ({ ...t, weight: score[t.id] / all * 100, seen: papers.reduce((a, p) => a + (p.counts[t.id] || 0), 0) })).sort((a, b) => b.weight - a.weight) };
}
export function highYield(papers, key) {
  const m = {}; papers.forEach(p => Object.entries(p[key] || {}).forEach(([k, n]) => { m[k] = (m[k] || 0) + n; }));
  return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 12);
}
const DAILY = /english|aptitude|reasoning|general knowledge|awareness|current affairs|quantitative|arithmetic/i;
// "Topic name - item, item, item" on each line or bullet.
export function parseSyllabus(raw) {
  const bullet = /^[\uf000-\uf0ff➢•▪●*–-]\s*/, number = /^(?:\d+[.)]|[a-z][.)])\s*/i, lines = [];
  const all = raw.replace(/\r/g, '').split('\n').map(s => s.trim()).filter(Boolean), bulleted = all.filter(s => bullet.test(s)).length >= 3;
  let open = !bulleted; // in a bulleted syllabus, only the bullets are topics; numbered lines are section headings
  all.forEach(s => {
    const starts = bulleted ? bullet.test(s) : number.test(s) || bullet.test(s) || !lines.length || /^[^,.]{3,60}[:–-]\s/.test(s);
    if (bulleted && number.test(s)) { open = false; return; }
    if (starts) { lines.push(s.replace(bullet, '').replace(number, '')); open = true; } else if (open && lines.length) lines[lines.length - 1] += ' ' + s;
  });
  const ids = new Set();
  return lines.map(l => {
    const m = l.match(/^(.{3,70}?)\s*(?::|–|-\s|\s-)\s*(.+)$/); if (!m) return null;
    const name = m[1].trim(), items = m[2].split(/[,;]|\s[–-]\s/).map(s => s.replace(/\b(and|etc)\b\.?/gi, ' ').replace(/[.\s]+/g, ' ').trim()).filter(s => s.length > 2 && s.length < 60);
    if (!items.length) return null;
    let id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'topic'; while (ids.has(id)) id += '-2'; ids.add(id);
    return { id, name, kind: DAILY.test(name) ? 'daily' : 'study', prior: Math.max(2, Math.min(10, items.length)), keywords: [name.toLowerCase(), ...items.map(s => s.toLowerCase())] };
  }).filter(Boolean);
}
