import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { makePlan, finishedTopics } from '../src/lib/plan.js'; import { weights, analysePaper, parseSyllabus } from '../src/lib/weightage.js';
import { problems, badge, readBatch } from '../src/lib/questions.js'; import { record, streak, emptyProgress, mergeProgress } from '../src/lib/progress.js';
const read = f => JSON.parse(fs.readFileSync(new URL('../src/data/' + f, import.meta.url)));
const topics = read('topics.json'), bank = read('questions.json').questions, set = { start: '2026-12-30', examDate: '2027-01-22' };
test('sample questions pass and earn the badge', () => bank.forEach(q => { assert.deepEqual(problems(q), []); assert.equal(badge(q, '2026-12-30').state, 'verified'); }));
test('badge is refused with one source, and ages', () => {
  const q = structuredClone(bank[0]); assert.equal(badge(q, '2027-06-01').state, 'old');
  q.verification.checks.pop(); assert.equal(badge(q, '2026-12-30').state, 'pending');
});
test('24 day plan', () => {
  const r = weights(topics, []).list, p = makePlan(set, r);
  assert.equal(p.length, 24); assert.equal(p[23].type, 'exam'); assert.equal(p[23].date, '2027-01-22');
  assert.equal(p.filter(d => d.type === 'mock').length, 4); assert.equal(p[0].blocks[0].topicId, r[0].id);
  const used = new Set(p.flatMap(d => d.blocks.map(b => b.topicId))); topics.filter(t => t.kind === 'study').forEach(t => assert.ok(used.has(t.id), t.id));
  p.filter(d => d.type === 'study').forEach(d => assert.ok(d.blocks.length > 0, d.date));
  console.log(p.map(d => `${d.day} ${d.date} ${d.type} ${d.blocks.map(b => b.topicId + ':' + b.hours.toFixed(1)).join(' ')} | ${d.dailyTopic || ''}`).join('\n'));
  const done = Object.fromEntries(p.slice(0, 5).map(d => [d.date, true])); assert.ok(finishedTopics(p, done).includes('purchase'));
});
test('past papers change the weightage', () => {
  const p = analysePaper('1. Which rule deals with Rule 154 of GFR on purchase?\n2. Under the RTI Act the CPIO replies in 30 days?\n3. The RTI Act information commission is formed under Section 12?\n4. Blah blah nothing here at all.', 2022, '', topics);
  assert.equal(p.total, 4); assert.equal(p.counts.rti, 2); assert.equal(p.unmatched, 1); assert.ok(p.rules['Rule 154']); assert.ok(p.limits['30 days']);
  const a = weights(topics, []).list.find(t => t.id === 'rti').weight, b = weights(topics, [p]).list.find(t => t.id === 'rti').weight; assert.ok(b > a);
  assert.throws(() => analysePaper('1. x', 2012, '', topics));
});
test('syllabus text', () => { const s = parseSyllabus('1. General Section:\n➢ Aptitude- Profit and Loss, Time and Work,\nDecimal Fractions\n➢ Right to Information: RTI act, RTIMIS.\n➢ E-Governance, Office Automation: office tools, cyber security'); console.log(s.map(x => x.name + '|' + x.kind + '|' + x.keywords.join(';'))); assert.equal(s.length, 3); assert.equal(parseSyllabus('Leave: earned leave, half pay\nRTI: fees, time limits').length, 2); assert.equal(s[0].kind, 'daily'); assert.ok(s[0].keywords.includes('decimal fractions')); });
test('batch import', () => { assert.equal(readBatch('```json\n' + JSON.stringify({ questions: bank }) + '\n```').good.length, 5); assert.equal(readBatch('oops').bad.length, 1); const b = structuredClone(bank); b[0].options.pop(); assert.equal(readBatch(JSON.stringify(b)).bad.length, 1); });
test('progress', () => {
  let p = emptyProgress(); p = record(p, 'x', false, '2026-12-30'); assert.ok(p.q.x.wrong); p = record(p, 'x', true, '2026-12-31'); assert.ok(p.q.x.wrong); p = record(p, 'x', true, '2026-12-31'); assert.ok(!p.q.x.wrong);
  assert.equal(streak(p, '2026-12-31'), 2); assert.equal(streak(p, '2027-01-01'), 2); assert.equal(streak(p, '2027-01-02'), 0);
  assert.equal(mergeProgress(emptyProgress(), p).q.x.n, 3);
});

import { mergeState } from '../src/lib/merge.js';
test('two devices', () => {
  const base = { settings: { name: 'A' }, topics: [], papers: [{ id: 1 }], batches: [], replanFrom: null };
  const local = { ...base, papers: [], updatedAt: 5, progress: { ...record(emptyProgress(), 'x', true, '2026-12-30'), doneDays: { d: false } } }, cloud = { ...base, updatedAt: 3, progress: { ...record(emptyProgress(), 'y', true, '2026-12-30'), doneDays: { d: true } } };
  const m = mergeState(local, cloud, [{ batchId: 'b', questions: [] }]);
  assert.deepEqual(Object.keys(m.progress.q).sort(), ['x', 'y']); assert.equal(m.papers.length, 0); assert.equal(m.progress.doneDays.d, false); assert.equal(m.batches.length, 1);
  assert.equal(mergeState({ ...local, updatedAt: 1 }, cloud).papers.length, 1);
});

import { TREES, nodesOf, questionsUnder, nextNode, treeOfNode } from '../src/lib/tree.js';
const counted = read('papers.json'), set1 = JSON.parse(fs.readFileSync(new URL('../public/bank/purchase-1.json', import.meta.url))).questions;
const files = JSON.parse(fs.readFileSync(new URL('../public/bank/index.json', import.meta.url))).files, sets = files.flatMap(f => JSON.parse(fs.readFileSync(new URL('../public/bank/' + f, import.meta.url))).questions);
test('each tree points only to its own questions, and covers all of them', () => {
  const all = [...bank, ...sets], seen = [];
  TREES.forEach(t => { const ids = new Set(all.filter(q => q.topicId === t.topicId).map(q => q.id)), u = questionsUnder(t.root), n = nodesOf(t).map(x => x.id); u.forEach(id => assert.ok(ids.has(id), id)); assert.equal(new Set(u).size, ids.size, t.topicId); assert.equal(u.length, ids.size, 'repeat in ' + t.topicId); seen.push(...n); });
  assert.equal(new Set(seen).size, seen.length); assert.equal(new Set(all.map(q => q.id)).size, all.length);
});
test('the next step is the first one not learned', () => { const t = TREES[1], a = nodesOf(t); assert.equal(nextNode(t, {}), a[0].id); assert.equal(nextNode(t, { [a[0].id]: 1 }), a[1].id); assert.equal(treeOfNode(a[3].id), t); });
test('plan with real counts', () => {
  const r = weights(topics, counted.papers).list; console.log(r.map(t => t.id + ' ' + t.weight.toFixed(1)).join(', '));
  const p = makePlan(set, r, [], 'purchase'); console.log(p.map(d => d.day + ' ' + d.date + ' ' + d.blocks.map(b => b.topicId + ':' + b.hours.toFixed(1)).join(' ')).join('\n'));
  assert.equal(p[0].blocks[0].topicId, 'purchase'); topics.filter(t => t.kind === 'study').forEach(t => assert.ok(p.some(d => d.blocks.some(b => b.topicId === t.id)), t.id));
});

import { convert, dailyMix, mockSet, MIX_TOTAL } from '../src/lib/general.js'; import { makeReport } from '../src/lib/report.js'; import { byTopic } from '../src/lib/progress.js';
const base = JSON.parse(fs.readFileSync(new URL('../public/general/base.json', import.meta.url))), gen = base.questions.map(q => convert(q, q.d || base.upTo)), full = [...bank, ...set1, ...gen], same = a => [...a];
test('general questions', () => {
  assert.equal(new Set(gen.map(q => q.id)).size, gen.length); gen.forEach(q => { assert.equal(q.options.filter(o => o.correct).length, 1); assert.ok(q.options.every(o => o.lesson && o.text), q.id); });
  const m = dailyMix(full, emptyProgress(), same); assert.equal(m.length, MIX_TOTAL); assert.equal(m.filter(q => q.sub === 'current').length, 3);
  const k = mockSet(full, weights(topics, counted.papers).list, 70, same); assert.equal(k.length, 70); assert.equal(new Set(k.map(q => q.id)).size, 70); const c = {}; k.forEach(q => { c[q.topicId] = (c[q.topicId] || 0) + 1; }); console.log('mock', JSON.stringify(c), 'kept in order', gen.filter(q => q.keepOrder).length);
});
test('report', () => {
  let p = record(emptyProgress(), bank[0].id, false, '2026-12-30', { pick: 'c', ms: 9000 }); p = record(p, gen[0].id, true, '2026-12-30', { pick: 'a', ms: 5000 });
  const r = makeReport({ state: { settings: { ...set, name: 'X' }, progress: p }, bank: full, plan: makePlan(set, weights(topics, counted.papers).list, [], 'purchase'), name: id => id, now: '2026-12-30' });
  assert.match(r, /My answer: ₹1,00,000\. Right: ₹50,000/); assert.match(r, /Day 1/); console.log(r);
});
