import { addDays, today } from './dates.js';
export const emptyProgress = () => ({ q: {}, daily: {}, doneDays: {}, bookmarks: {}, finished: {}, mocks: [], learned: {} });
export function record(p, id, ok, date = today(), { pick, ms } = {}) {
  const o = p.q[id] || { n: 0, ok: 0, run: 0, wrong: false }, d = p.daily[date] || { n: 0, ok: 0 }, run = ok ? o.run + 1 : 0;
  return { ...p,
    q: { ...p.q, [id]: { n: o.n + 1, ok: o.ok + (ok ? 1 : 0), run, wrong: ok ? (o.wrong && run < 2) : true, at: Date.now(), ...(ok ? (o.pick ? { pick: o.pick } : {}) : pick ? { pick } : {}), ...(ms ? { ms: Math.round(o.ms ? (o.ms * o.n + ms) / (o.n + 1) : ms) } : o.ms ? { ms: o.ms } : {}) } },
    daily: { ...p.daily, [date]: { ...d, n: d.n + 1, ok: d.ok + (ok ? 1 : 0) } } };
}
export function streak(p, now = today()) {
  const on = d => p.daily[d]?.n > 0 || p.doneDays[d];
  let d = on(now) ? now : addDays(now, -1), n = 0;
  while (on(d)) { n++; d = addDays(d, -1); }
  return n;
}
export function byTopic(p, bank) {
  const m = {}; bank.forEach(q => { const s = p.q[q.id]; if (s) { const t = m[q.topicId] ||= { n: 0, ok: 0 }; t.n += s.n; t.ok += s.ok; } });
  return m;
}
export const weak = (p, bank) => Object.entries(byTopic(p, bank)).filter(([, s]) => s.n >= 3 && s.ok / s.n < .7).sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n).map(([id, s]) => ({ id, pct: Math.round(s.ok / s.n * 100) }));
const newer = (a, b, f) => { const r = { ...a }; for (const k in b) if (!(k in r) || f(b[k]) > f(r[k])) r[k] = b[k]; return r; };
// Joins progress from two devices. For each item the newer or larger record is kept.
// Ticks and finished topics follow the device that was used last, so an undone tick stays undone.
export const mergeProgress = (a, b, bIsNewer = false) => ({
  q: newer(a.q, b.q || {}, x => x.at || 0), daily: newer(a.daily, b.daily || {}, x => x.n),
  doneDays: bIsNewer ? { ...a.doneDays, ...b.doneDays } : { ...b.doneDays, ...a.doneDays },
  finished: bIsNewer ? b.finished || {} : a.finished,
  learned: { ...(b.learned || {}), ...(a.learned || {}) },
  bookmarks: newer(a.bookmarks, b.bookmarks || {}, x => x.at),
  mocks: [...new Map([...(b.mocks || []), ...a.mocks].map(m => [m.at, m])).values()].sort((x, y) => x.at - y.at),
});
