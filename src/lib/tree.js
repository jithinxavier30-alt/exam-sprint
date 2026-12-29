import purchase from '../data/tree-purchase.json' with { type: 'json' };
export const TREES = [purchase];
const walk = (n, path, f) => { const p = [...path, n]; f(n, p); n.children.forEach(c => walk(c, p, f)); };
export const nodesOf = t => { const r = []; walk(t.root, [], n => r.push(n)); return r; };
export const questionsUnder = n => { const r = []; walk(n, [], x => r.push(...x.q)); return r; };
const spot = {};
TREES.forEach(t => walk(t.root, [], (n, p) => n.q.forEach(id => { spot[id] = { tree: t, node: n, path: p }; })));
export const placeOf = id => spot[id];
export const pathTo = (t, id) => { let r = []; walk(t.root, [], (n, p) => { if (n.id === id) r = p; }); return r; };
