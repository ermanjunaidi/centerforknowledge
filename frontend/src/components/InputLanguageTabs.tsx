import { LANGUAGES, type Lang, useI18n } from "@/i18n/i18n-context"
import { cn } from "@/lib/utils"

// Chooses which language an admin form is editing: English writes the base
// fields, Indonesian writes the translation (empty = falls back to English).
export default function InputLanguageTabs({
  value,
  onChange,
  className,
}: {
  value: Lang
  onChange: (lang: Lang) => void
  className?: string
}) {
  const { t } = useI18n()
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <span className="text-xs font-medium text-muted-foreground">{t("Input language")}</span>
      <div className="inline-flex rounded-md border bg-muted/30 p-0.5 text-xs font-semibold" role="group">
        {LANGUAGES.map((l) => (
          <button
            key={l.code}
            type="button"
            aria-pressed={value === l.code}
            onClick={() => onChange(l.code)}
            className={cn(
              "rounded px-2.5 py-1 transition-colors",
              value === l.code ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {l.label}
            {l.code === "en" && <span className="ml-1 font-normal opacity-70">({t("default")})</span>}
          </button>
        ))}
      </div>
    </div>
  )
}
