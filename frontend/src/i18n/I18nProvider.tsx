import { useCallback, useEffect, useMemo, useState } from "react"

import {
  DEFAULT_LANG,
  I18nContext,
  localeOf,
  translate,
  type Lang,
  type TranslateVars,
} from "./i18n-context"

const STORAGE_KEY = "lang"

function readStoredLang(): Lang {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    return v === "id" || v === "en" ? v : DEFAULT_LANG
  } catch {
    return DEFAULT_LANG
  }
}

// Holds the visitor's chosen language (default English), remembered per
// browser. Shared by the public site and the admin dashboard.
export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readStoredLang)

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const setLang = useCallback((next: Lang) => {
    setLangState(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Private mode / blocked storage: the choice just won't persist.
    }
  }, [])

  const t = useCallback((text: string, vars?: TranslateVars) => translate(lang, text, vars), [lang])

  const value = useMemo(() => ({ lang, setLang, t, locale: localeOf(lang) }), [lang, setLang, t])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
