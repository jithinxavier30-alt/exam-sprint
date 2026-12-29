import { useEffect, useState } from 'react';
import defaultTopics from '../data/topics.json';
import { emptyProgress } from './progress.js';
const KEY = 'exam-sprint.v1';
export const defaults = () => ({
  settings: { name: 'Office Assistant (Multi-skill)', start: '2026-12-30', examDate: '2027-01-22', weekdayHours: 2, weekendHours: 5, mockMinutes: 120, mockQuestions: 70 },
  topics: defaultTopics, papers: [], batches: [], progress: emptyProgress(), replanFrom: null, updatedAt: 0,
});
export function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) { const d = defaults(); return { ...d, ...s, settings: { ...d.settings, ...s.settings }, progress: { ...d.progress, ...s.progress } }; } } catch { /* no saved copy */ }
  return defaults();
}
export function useStore() {
  const [state, setState] = useState(load), [saveError, setSaveError] = useState(false);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(state)); setSaveError(false); } catch { setSaveError(true); } }, [state]);
  const update = f => setState(s => ({ ...s, ...(typeof f === 'function' ? f(s) : f), updatedAt: Date.now() }));
  return [state, update, setState, saveError];
}
