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

// English and Bangla words that say little about which problem a report describes
const STOP = new Set([
  'the', 'a', 'an', 'in', 'of', 'is', 'are', 'and', 'on', 'not', 'it', 'to', 'my', 'class', 'from', 'at', 'very', 'this', 'was',
  'একটি', 'একটা', 'এবং', 'ও', 'না', 'নেই', 'থেকে', 'হচ্ছে', 'করছে', 'আছে', 'এর', 'এই', 'খুব', 'আমাদের', 'আমার', 'শ্রেণির',
  'শ্রেণি', 'ক্লাসের', 'ক্লাস', 'দিয়ে', 'হয়েছে', 'হয়', 'করে', 'কাজ', 'করা', 'যায়', 'যাচ্ছে', 'সব', 'জন্য',
]);
const words = (t) => new Set((t.toLowerCase().match(/[a-z0-9-]+|[\u0980-\u09FF]+/g) || []).filter((w) => !STOP.has(w)));

// Fallback when the AI service is unavailable, and for Bangla reports: share of words in common
export function wordOverlap(a, b) {
  const x = words(a);
  const y = words(b);
  if (!x.size || !y.size) return 0;
  return [...x].filter((w) => y.has(w)).length / Math.min(x.size, y.size);
}

// The AI model (all-MiniLM-L6-v2) was trained on English only: on Bangla text every report looks ~97% alike and
// its categories are guesses. Reports written mostly in Bangla script are matched by shared words instead.
export function isBangla(text) {
  const bangla = (text.match(/[\u0980-\u09FF]/g) || []).length;
  const latin = (text.match(/[A-Za-z]/g) || []).length;
  return bangla > latin;
}
