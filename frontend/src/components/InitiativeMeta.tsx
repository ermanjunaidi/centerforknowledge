import { HandCoins, Handshake, Layers, MapPin, type LucideIcon } from "lucide-react"
import type { MetaKind, TaglineMeta } from "@/lib/initiativeMeta"
import { cn } from "@/lib/utils"

// Baris metadata program berikon (📍 lokasi · 🤝 mitra · pendanaan · program),
// hasil splitTagline() dari @/lib/initiativeMeta.

const ICONS: Record<MetaKind, LucideIcon> = {
  location: MapPin,
  partner: Handshake,
  funding: HandCoins,
  programs: Layers,
}

export default function InitiativeMeta({ meta, className }: { meta: TaglineMeta[]; className?: string }) {
  if (meta.length === 0) return null
  return (
    <ul className={cn("flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] leading-snug", className)}>
      {meta.map((m) => {
        const Icon = ICONS[m.kind]
        return (
          <li key={`${m.label}-${m.value}`} className="inline-flex items-start gap-1.5" title={m.label}>
            <Icon className="mt-px size-3.5 shrink-0 text-cki-gold" strokeWidth={2.25} aria-hidden="true" />
            <span>
              <span className="sr-only">{m.label}: </span>
              {m.value}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
