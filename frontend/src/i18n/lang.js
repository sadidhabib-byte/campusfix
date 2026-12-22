// The chosen language, outside React, so plain helpers (dates, durations, server messages) read the same one as
// the components. index.jsx holds the React side: the provider, useT() and the switch.
import BN from './bn.js'

const KEY = 'campusfix.lang'
const LANGS = ['en', 'bn']
const BN_DIGITS = '০১২৩৪৫৬৭৮৯'

function initialLang() {
  try {
    const saved = localStorage.getItem(KEY)
    if (LANGS.includes(saved)) return saved
  } catch {
    // private window
  }
  return navigator.language?.toLowerCase().startsWith('bn') ? 'bn' : 'en'
}

// Kept outside React too, so plain helpers (dates, durations) read the same language as the components
let current = initialLang()
document.documentElement.lang = current

// Called by LangProvider; components redraw through its state
export function setCurrentLang(next) {
  current = next
  document.documentElement.lang = next
  try {
    localStorage.setItem(KEY, next)
  } catch {
    // private window: lasts for this tab only
  }
}

export const getLang = () => current

// 12 → "১২" in Bangla; leaves letters alone, so "7-B" becomes "৭-B"
export const num = (value) => (current === 'bn' ? String(value).replace(/\d/g, (d) => BN_DIGITS[d]) : String(value))

// t('{n} open', { n: 3 }); numbers in vars are shown in the current language's digits
export function t(text, vars) {
  const template = current === 'bn' ? (BN[text] ?? text) : text
  if (!vars) return template
  return template.replace(/\{(\w+)\}/g, (all, k) => (k in vars ? (typeof vars[k] === 'number' ? num(vars[k]) : vars[k]) : all))
}

// Locale for dates: Bangla month names and digits, or the device's own English format
export const dateLocale = () => (current === 'bn' ? 'bn-BD' : undefined)
