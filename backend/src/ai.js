// Client for the Python AI service. Every call has a short timeout and returns null when the service is down
// or still loading, so reporting never waits on the AI (PB-08 acceptance criterion: 3 s, then the fallback).
import { config } from './config.js';

const TIMEOUT_MS = 3000;

export async function callAi(path, body) {
  try {
    const res = await fetch(`${config.aiServiceUrl}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

// Same-location, same-category, same-priority open issues at or above this cosine similarity are likely duplicates
// (precision 0.74, recall 0.73 on the labelled dataset: ai-service/scripts/baseline_eval.py)
export const DUPLICATE_THRESHOLD = 0.66;

const STOP = new Set(['the', 'a', 'an', 'in', 'of', 'is', 'are', 'and', 'on', 'not', 'it', 'to', 'my', 'class', 'from', 'at', 'very', 'this', 'was']);
const words = (t) => new Set((t.toLowerCase().match(/[a-z0-9-]+/g) || []).filter((w) => !STOP.has(w)));

// Fallback when the AI service is unavailable: share of words in common
export function wordOverlap(a, b) {
  const x = words(a);
  const y = words(b);
  if (!x.size || !y.size) return 0;
  return [...x].filter((w) => y.has(w)).length / Math.min(x.size, y.size);
}
