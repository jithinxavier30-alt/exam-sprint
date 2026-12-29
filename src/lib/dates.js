// Dates are plain "YYYY-MM-DD" text in local time.
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const today = () => iso(new Date());
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const diff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
export const isWeekend = s => [0, 6].includes(parse(s).getDay());
export const nice = (s, o = { day: 'numeric', month: 'short' }) => parse(s).toLocaleDateString('en-IN', o);
export const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && iso(parse(s)) === s;
