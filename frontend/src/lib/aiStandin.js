// Keyword stand-in for the AI category/priority suggestion when the AI service is offline (PB-08), and for reports
// written in Bangla, which the English-only AI model cannot read. Words match by their start, so Bangla endings
// (ফ্যানটা, পানির) still count.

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
const CATEGORY_WORDS_BN = {
  Electrical: ['ফ্যান', 'পাখা', 'লাইট', 'বাতি', 'আলো', 'তার', 'বিদ্যুৎ', 'কারেন্ট', 'সুইচ', 'সকেট', 'এসি', 'বাল্ব', 'স্পার্ক', 'ফুলকি'],
  'Plumbing & Water': ['পানি', 'জল', 'কল', 'পাইপ', 'লিক', 'চুইয়ে', 'টয়লেট', 'ফ্লাশ', 'ট্যাপ'],
  'Furniture & Building': ['বেঞ্চ', 'চেয়ার', 'দরজা', 'জানালা', 'কাচ', 'কাঁচ', 'ডেস্ক', 'টেবিল', 'বোর্ড', 'দেয়াল', 'দেওয়াল', 'তালা', 'পেরেক', 'ছাদ'],
  Cleanliness: ['ময়লা', 'নোংরা', 'পরিষ্কার', 'ধুলা', 'ধুলো', 'গন্ধ', 'দুর্গন্ধ', 'ডাস্টবিন', 'আবর্জনা', 'ঝাড়ু', 'সাবান'],
  'IT & Wi-Fi': ['ওয়াইফাই', 'ওয়াই-ফাই', 'ইন্টারনেট', 'নেট', 'কম্পিউটার', 'পিসি', 'প্রিন্টার', 'নেটওয়ার্ক', 'পোর্টাল'],
  'Projector & Lab Equipment': ['প্রজেক্টর', 'স্পিকার', 'মাইক্রোস্কোপ', 'ল্যাব', 'যন্ত্র', 'স্ক্রিন'],
  Transport: ['বাস', 'ড্রাইভার', 'চালক', 'রুট', 'গাড়ি', 'ভ্যান'],
  'Fees & Administration': ['ফি', 'বেতন', 'রসিদ', 'প্রবেশপত্র', 'সার্টিফিকেট', 'সনদ'],
}
const URGENT_WORDS_BN = ['স্পার্ক', 'ফুলকি', 'আগুন', 'ধোঁয়া', 'পুড়', 'শক', 'বিপজ্জনক', 'বিপদ', 'আহত', 'লিক', 'পেরেক', 'কাচ', 'কাঁচ', 'খোলা তার']
const LOW_WORDS_BN = ['রং', 'নোটিশ', 'পর্দা', 'মাকড়সা', 'ধুলা', 'ধুলো']
const URGENT_WORDS = ['spark', 'sparks', 'sparking', 'burning', 'fire', 'smoke', 'leak', 'leaking', 'flood', 'nail', 'exposed',
  'dangerous', 'injured', 'shock', 'glass']
const LOW_WORDS = ['paint', 'notice', 'curtain', 'dust', 'spider', 'peeling']
const STOP = new Set(['the', 'a', 'an', 'in', 'of', 'is', 'are', 'and', 'on', 'not', 'it', 'to', 'my', 'our', 'class', 'from', 'at', 'very', 'this', 'was'])

export const words = (text) => (text.toLowerCase().match(/[a-z0-9-]+|[\u0980-\u09FF]+/g) || []).filter((w) => !STOP.has(w))
const bangla = (w) => /[\u0980-\u09FF]/.test(w)

export function suggest(text) {
  const ws = words(text)
  if (ws.length < 2) return null
  let best = 'Other'
  let hits = 0
  for (const [cat, list] of Object.entries(CATEGORY_WORDS)) {
    const all = [...list, ...CATEGORY_WORDS_BN[cat]]
    const n = ws.filter((w) => all.some((k) => w.startsWith(k))).length
    if (n > hits) {
      best = cat
      hits = n
    }
  }
  const has = (en, bn) => ws.some((w) => (bangla(w) ? bn.some((k) => w.startsWith(k)) : en.includes(w)))
  const priority = has(URGENT_WORDS, URGENT_WORDS_BN) ? 'URGENT' : has(LOW_WORDS, LOW_WORDS_BN) ? 'LOW' : 'NORMAL'
  return { category: best, priority, confidence: hits ? Math.min(0.95, 0.6 + 0.12 * hits) : 0.35 }
}
