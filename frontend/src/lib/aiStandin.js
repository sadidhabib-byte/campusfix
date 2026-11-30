// Keyword stand-in for the AI category/priority suggestion until the AI service connects (Sprint 3, PB-08).

const CATEGORY_WORDS = {
  Electrical: ['fan', 'light', 'spark', 'wire', 'ac', 'air', 'conditioner', 'socket', 'power', 'electric', 'switch', 'bulb'],
  'Plumbing & Water': ['water', 'leak', 'leaking', 'tap', 'pipe', 'flush', 'toilet', 'drip', 'dripping', 'flood'],
  'Furniture & Building': ['bench', 'chair', 'door', 'window', 'glass', 'desk', 'whiteboard', 'wall', 'paint', 'lock', 'nail'],
  Cleanliness: ['dirty', 'clean', 'cleaned', 'dust', 'smell', 'dustbin', 'garbage', 'sweep', 'soap', 'trash'],
  'IT & Wi-Fi': ['wifi', 'wi-fi', 'internet', 'computer', 'computers', 'pc', 'printer', 'network', 'portal'],
  'Projector & Lab Equipment': ['projector', 'speaker', 'microscope', 'lab', 'equipment', 'screen'],
  Transport: ['bus', 'driver', 'route', 'transport', 'van'],
  'Fees & Administration': ['fee', 'fees', 'receipt', 'admit', 'card', 'certificate'],
}
const URGENT_WORDS = ['spark', 'sparks', 'sparking', 'burning', 'fire', 'smoke', 'leak', 'leaking', 'flood', 'nail', 'exposed',
  'dangerous', 'injured', 'shock', 'glass']
const LOW_WORDS = ['paint', 'notice', 'curtain', 'dust', 'spider', 'peeling']
const STOP = new Set(['the', 'a', 'an', 'in', 'of', 'is', 'are', 'and', 'on', 'not', 'it', 'to', 'my', 'our', 'class', 'from', 'at', 'very', 'this', 'was'])

export const words = (text) => (text.toLowerCase().match(/[a-z0-9-]+/g) || []).filter((w) => !STOP.has(w))

export function suggest(text) {
  const ws = words(text)
  if (ws.length < 2) return null
  let best = 'Other'
  let hits = 0
  for (const [cat, list] of Object.entries(CATEGORY_WORDS)) {
    const n = ws.filter((w) => list.some((k) => w.startsWith(k))).length
    if (n > hits) {
      best = cat
      hits = n
    }
  }
  const priority = ws.some((w) => URGENT_WORDS.includes(w)) ? 'URGENT' : ws.some((w) => LOW_WORDS.includes(w)) ? 'LOW' : 'NORMAL'
  return { category: best, priority, confidence: hits ? Math.min(0.95, 0.6 + 0.12 * hits) : 0.35 }
}
