// Language context + hook, separate from the provider component so React
// Fast Refresh keeps working (same split as context/auth-context.ts).
//
// UI strings are written in English in the source and passed through t();
// the Indonesian dictionary (./id.ts) maps English → Indonesian. Missing
// entries fall back to the English text, so an untranslated string never
// breaks the page.

import { createContext, useContext } from "react"

import { ID } from "./id"

export type Lang = "en" | "id"

export const DEFAULT_LANG: Lang = "en"

export const LANGUAGES: { code: Lang; short: string; label: string }[] = [
  { code: "en", short: "EN", label: "English" },
  { code: "id", short: "ID", label: "Bahasa Indonesia" },
]

export type TranslateVars = Record<string, string | number>

export interface I18nContextType {
  lang: Lang
  setLang: (lang: Lang) => void
  /** Translate an English UI string; `{name}` placeholders take `vars`. */
  t: (text: string, vars?: TranslateVars) => string
  /** BCP 47 locale for Intl date/number formatting. */
  locale: string
}

export function translate(lang: Lang, text: string, vars?: TranslateVars): string {
  const base = lang === "id" ? (ID[text] ?? text) : text
  if (!vars) return base
  return base.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m))
}

export function localeOf(lang: Lang): string {
  return lang === "id" ? "id-ID" : "en-US"
}

export const I18nContext = createContext<I18nContextType | undefined>(undefined)

export function useI18n() {
  const context = useContext(I18nContext)
  if (!context) {
    throw new Error("useI18n must be used within an I18nProvider")
  }
  return context
}
