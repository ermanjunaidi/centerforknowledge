// Tagline program ditulis bebas lewat admin dan diakhiri metadata seperti
// "Location: Semarang Partner: LRC-KJHAM" (EN) atau
// "Wilayah: Semarang, Mitra: LRC-KJHAM" (ID). splitTagline memisahkan
// paragraf deskripsi dari metadata itu supaya bisa ditampilkan sebagai
// baris kecil berikon yang mudah dipindai.

export type MetaKind = "location" | "partner" | "funding" | "programs"

const LABELS: Record<string, MetaKind> = {
  Location: "location",
  Wilayah: "location",
  Partner: "partner",
  Partners: "partner",
  Mitra: "partner",
  Consortium: "partner",
  Konsorsium: "partner",
  Funding: "funding",
  Pendanaan: "funding",
  Programs: "programs",
  Program: "programs",
}

// Label harus diawali huruf kapital dan langsung diikuti titik dua, jadi
// kalimat biasa seperti "Program ini …" tidak ikut terpotong.
const LABEL_RE = new RegExp(`(?:^|[\\s.,;])(${Object.keys(LABELS).join("|")}):\\s*`, "g")

export interface TaglineMeta {
  kind: MetaKind
  label: string
  value: string
}

export function splitTagline(tagline: string): { body: string; meta: TaglineMeta[] } {
  const matches = [...(tagline ?? "").matchAll(LABEL_RE)]
  if (matches.length === 0) return { body: tagline ?? "", meta: [] }
  const meta: TaglineMeta[] = matches.map((m, i) => {
    const start = (m.index ?? 0) + m[0].length
    const end = i + 1 < matches.length ? (matches[i + 1].index ?? tagline.length) : tagline.length
    const value = tagline
      .slice(start, end)
      .trim()
      .replace(/[\s,;.]+$/, "")
    return { kind: LABELS[m[1]], label: m[1], value }
  })
  const body = tagline
    .slice(0, matches[0].index ?? 0)
    .trim()
    .replace(/[,;]$/, ".")
  return { body, meta: meta.filter((m) => m.value) }
}

// Lokasi program (untuk menautkan titik peta/wilayah ke programnya).
export function taglineLocations(tagline: string): string[] {
  return splitTagline(tagline)
    .meta.filter((m) => m.kind === "location")
    .flatMap((m) => m.value.split(/,|\band\b|\bdan\b/))
    .map((s) => s.trim())
    .filter(Boolean)
}
