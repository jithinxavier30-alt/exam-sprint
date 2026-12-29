// Checks every question file before it goes live: node tests/check-bank.mjs [file ...]
import fs from 'node:fs'; import { readBatch, badge } from '../src/lib/questions.js';
const dir = new URL('../public/bank/', import.meta.url), files = process.argv.slice(2);
const list = files.length ? files : [new URL('../src/data/questions.json', import.meta.url), ...JSON.parse(fs.readFileSync(new URL('index.json', dir))).files.map(f => new URL(f, dir))];
let fail = false;
for (const f of list) { const r = readBatch(fs.readFileSync(f, 'utf8')), p = r.good.filter(q => badge(q).state !== 'verified'); console.log(String(f).split('/').pop(), 'good', r.good.length, 'bad', r.bad.length, 'not double-checked', p.length); r.bad.forEach(b => console.log('  ', b.id, b.why.join('; '))); if (r.bad.length) fail = true; }
process.exit(fail ? 1 : 0);
