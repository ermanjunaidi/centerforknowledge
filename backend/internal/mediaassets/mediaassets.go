// Package mediaassets embeds the seed images that used to live in the
// frontend's public/wri static folder. The backend ships them in its own
// binary (go:embed) so a fresh install seeds the media table with the full
// initial catalog without needing access to frontend sources at runtime.
package mediaassets

import "embed"

// Files holds every seed asset under files/, served verbatim into the
// media table during bootstrap (only for filenames not yet present,
// so admin replacements/uploads are never overwritten).
//
//go:embed all:files
var Files embed.FS
