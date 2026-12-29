// node tools/build-general.mjs <folder with Typing Journey packs>: makes public/general/base.json
import fs from 'node:fs'; import { wanted, slim } from '../src/lib/general.js';
const dir = process.argv[2], { packs } = JSON.parse(fs.readFileSync(dir + '/index.json')), use = packs.filter(p => ['daily', 'weekly', 'current'].includes(p.kind)), seen = new Set(), questions = [];
use.forEach(p => JSON.parse(fs.readFileSync(dir + '/' + p.file)).questions.filter(wanted).forEach(q => { const k = q.q.toLowerCase().replace(/\W+/g, ' ') + '|' + q.o[q.a]; if (!seen.has(k)) { seen.add(k); questions.push({ ...slim(q), ...(q.t === 'currentaffairs' ? { d: p.date } : {}) }); } }));
fs.writeFileSync(new URL('../public/general/base.json', import.meta.url), JSON.stringify({ upTo: use.map(p => p.date).sort().at(-1), questions }));
const c = {}; questions.forEach(q => { c[q.t] = (c[q.t] || 0) + 1; }); console.log(questions.length, c);
