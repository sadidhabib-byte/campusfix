// English / Bangla for every screen. English text is the key: t('Log out') shows the Bangla from bn.js, or the
// English itself if no translation exists yet, so a missing entry never breaks a page. What people type (titles,
// descriptions, notes) is shown as written; names the server sends (rooms, categories, messages) go through
// name() and message() in server.js. The language itself lives in lang.js.
import { createContext, useCallback, useContext, useState } from 'react'
import { getLang, num, setCurrentLang, t } from './lang.js'

const LangContext = createContext({ lang: getLang(), setLang: () => {} })

export function LangProvider({ children }) {
  const [lang, setState] = useState(getLang)
  const setLang = useCallback((next) => {
    setCurrentLang(next)
    setState(next)
  }, [])
  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>
}

// Every component that shows text calls this, so it redraws when the language changes
// eslint-disable-next-line react-refresh/only-export-components
export function useT() {
  const { lang, setLang } = useContext(LangContext)
  return { t, num, lang, setLang }
}

// The switch in the header and on the login page: shows the language you would switch to
export function LangSwitch({ className = '' }) {
  const { lang, setLang } = useT()
  const other = lang === 'bn' ? 'en' : 'bn'
  return (
    <button
      type="button"
      onClick={() => setLang(other)}
      lang={other}
      aria-label={other === 'bn' ? 'বাংলায় দেখুন (Switch to Bangla)' : 'Switch to English (ইংরেজিতে দেখুন)'}
      className={`rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium hover:bg-slate-100 ${className}`}
    >
      {other === 'bn' ? 'বাংলা' : 'English'}
    </button>
  )
}
