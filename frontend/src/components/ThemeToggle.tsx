import { Moon, Sun } from "lucide-react"

import { useI18n } from "@/i18n/i18n-context"
import { cn } from "@/lib/utils"
import { useTheme } from "@/theme/theme-context"

// Light/dark switch. `variant="landing"` matches the landing header icon
// buttons; the default variant sits next to LanguageSwitcher elsewhere.
export default function ThemeToggle({
  variant = "default",
  className,
}: {
  variant?: "default" | "landing"
  className?: string
}) {
  const { theme, toggleTheme } = useTheme()
  const { t } = useI18n()
  const label = theme === "dark" ? t("Switch to light mode") : t("Switch to dark mode")
  const Icon = theme === "dark" ? Sun : Moon

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={cn(
        "grid cursor-pointer place-items-center transition-colors",
        variant === "landing"
          ? "size-9 text-cki-ink hover:text-cki-green sm:size-10"
          : "size-7 rounded-md border bg-muted/30 text-muted-foreground hover:text-foreground",
        className,
      )}
    >
      <Icon className={variant === "landing" ? "size-5" : "size-3.5"} strokeWidth={2.25} />
    </button>
  )
}
