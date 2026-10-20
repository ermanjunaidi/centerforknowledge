import { LANGUAGES, useI18n } from "@/i18n/i18n-context"
import { cn } from "@/lib/utils"

// EN | ID toggle. `variant="landing"` renders unstyled markup that the
// landing theme styles via .lang-switch (landing.css); the default variant
// uses Tailwind for the admin/auth pages.
export default function LanguageSwitcher({
  variant = "default",
  className,
}: {
  variant?: "default" | "landing"
  className?: string
}) {
  const { lang, setLang, t } = useI18n()

  if (variant === "landing") {
    return (
      <div className={cn("lang-switch", className)} role="group" aria-label={t("Language")}>
        {LANGUAGES.map((l) => (
          <button
            key={l.code}
            type="button"
            lang={l.code}
            aria-pressed={lang === l.code}
            title={l.label}
            onClick={() => setLang(l.code)}
          >
            {l.short}
          </button>
        ))}
      </div>
    )
  }

  return (
    <div
      className={cn("inline-flex rounded-md border bg-muted/30 p-0.5 text-xs font-semibold", className)}
      role="group"
      aria-label={t("Language")}
    >
      {LANGUAGES.map((l) => (
        <button
          key={l.code}
          type="button"
          lang={l.code}
          aria-pressed={lang === l.code}
          title={l.label}
          onClick={() => setLang(l.code)}
          className={cn(
            "rounded px-2 py-1 transition-colors",
            lang === l.code ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {l.short}
        </button>
      ))}
    </div>
  )
}
