import { isDate, diff, today } from './dates.js';
const text = v => typeof v === 'string' && v.trim().length > 0;
const web = u => { try { return ['https:', 'http:'].includes(new URL(u).protocol); } catch { return false; } };
export const RECHECK_AFTER = 60;

// Returns a list of problems. An empty list means the question can be used.
export function problems(q) {
  const e = [];
  if (!q || typeof q !== 'object') return ['Not a question'];
  if (!text(q.id)) e.push('id is missing');
  if (!text(q.topicId)) e.push('topicId is missing');
  if (!text(q.question)) e.push('question text is missing');
  const o = Array.isArray(q.options) ? q.options : [];
  if (o.length !== 4) e.push('must have exactly 4 options');
  if (o.filter(x => x?.correct === true).length !== 1) e.push('must have exactly 1 correct option');
  if (new Set(o.map(x => x?.id)).size !== o.length) e.push('option ids repeat');
  if (new Set(o.map(x => String(x?.text).trim().toLowerCase())).size !== o.length) e.push('two options are the same');
  o.forEach((x, i) => ['id', 'text', 'belongsTo', 'lesson', 'ref'].forEach(k => { if (!text(x?.[k])) e.push(`option ${i + 1}: ${k} is missing`); }));
  return e;
}
// The badge needs a date, a rule, and two different sources, one of them recent-order or consolidated or cross-check.
export function badge(q, now = today()) {
  if (q.general) return { state: 'general', checks: [] };
  const v = q.verification || {}, c = (Array.isArray(v.checks) ? v.checks : []).filter(x => x && text(x.ref) && web(x.url));
  const two = new Set(c.map(x => x.url)).size >= 2;
  const latest = c.some(x => ['latest_order', 'consolidated', 'cross_check'].includes(x.role));
  if (v.status !== 'verified' || !isDate(v.asOf) || v.asOf > now || !text(v.rule) || !two || !latest) return { state: 'pending', checks: c };
  return { state: diff(v.asOf, now) > RECHECK_AFTER ? 'old' : 'verified', checks: c };
}
export function readBatch(raw) {
  let j;
  try { j = JSON.parse(raw.replace(/^\s*```(?:json)?/i, '').replace(/```\s*$/, '')); }
  catch { return { good: [], bad: [{ id: 'File', why: ['This is not valid JSON. Copy the full answer, from the first { to the last }.'] }] }; }
  const list = Array.isArray(j) ? j : j?.questions;
  if (!Array.isArray(list)) return { good: [], bad: [{ id: 'File', why: ['No "questions" list found'] }] };
  const good = [], bad = [], seen = new Set();
  list.forEach((q, i) => {
    const why = problems(q);
    if (q?.id && seen.has(q.id)) why.push('same id used twice');
    if (why.length) bad.push({ id: String(q?.id || `Question ${i + 1}`), why }); else { seen.add(q.id); good.push(q); }
  });
  return { good, bad };
}
export const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
