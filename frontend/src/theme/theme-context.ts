// Theme context + hook, separate from the provider component so React
// Fast Refresh keeps working (same split as i18n/i18n-context.ts).
//
// The active theme is applied as the `dark` class on <html>; index.css
// switches every color token under `.dark`. index.html sets the class
// before the first paint so a dark-mode visitor never sees a white flash.

import { createContext, useContext } from "react"

export type Theme = "light" | "dark"

export const THEME_STORAGE_KEY = "theme"

export interface ThemeContextType {
  theme: Theme
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
}

export const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider")
  }
  return context
}
