import { mergeProgress } from './progress.js';
// Settings, topics and papers come from the device used last. Answers and question batches from both are kept.
export function mergeState(local, cloud, batches = []) {
  if (!cloud) return local;
  const newer = (cloud.updatedAt || 0) > (local.updatedAt || 0);
  const base = newer ? { ...local, settings: cloud.settings, topics: cloud.topics, papers: cloud.papers || [], replanFrom: cloud.replanFrom ?? null, updatedAt: cloud.updatedAt } : local;
  return { ...base,
    batches: [...new Map([...batches, ...local.batches].map(b => [b.batchId, b])).values()],
    progress: mergeProgress(local.progress, cloud.progress || {}, newer) };
}
