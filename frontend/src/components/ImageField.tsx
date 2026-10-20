import { useRef, useState } from "react"
import { ImagePlus, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ApiError, mediaApi } from "@/lib/api"
import { useI18n } from "@/i18n/i18n-context"

interface ImageFieldProps {
  id: string
  label?: string
  value: string
  onChange: (value: string) => void
}

// ImageField combines a manual path input with an Upload button that posts
// the file to /api/media and writes the returned /api/media/<file> URL back
// into the form via onChange. Preview renders the current value; a broken
// URL (deleted storage row, typo) collapses the preview instead of showing
// a jagged icon, mirroring the landing-page fallback behaviour.
export default function ImageField({
  id,
  label,
  value,
  onChange,
}: ImageFieldProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const { t } = useI18n()
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [failedPreview, setFailedPreview] = useState<string | null>(null)

  const handleFile = async (file?: File) => {
    if (!file) return
    setUploading(true)
    setError(null)
    try {
      const res = await mediaApi.upload(file)
      onChange(res.url)
      setFailedPreview(null)
    } catch (e) {
      setError(e instanceof ApiError ? t(e.message) : t("Upload failed"))
    } finally {
      setUploading(false)
      // Reset so picking the same file twice in a row still fires onChange.
      if (fileRef.current) fileRef.current.value = ""
    }
  }

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label ?? t("Image")}</Label>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={t("/api/media/… (or upload)")}
          className="min-w-40 flex-1"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
        >
          {uploading ? (
            <Loader2 className="mr-1 h-4 w-4 animate-spin" />
          ) : (
            <ImagePlus className="mr-1 h-4 w-4" />
          )}
          {uploading ? t("Uploading…") : t("Upload")}
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/gif,image/webp,image/svg+xml"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
      </div>
      {value && failedPreview !== value && (
        <img
          src={value}
          alt=""
          loading="lazy"
          onError={() => setFailedPreview(value)}
          className="h-16 w-auto max-w-40 rounded-md border object-cover"
        />
      )}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}
