package handlers

import (
	"bytes"
	"errors"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"

	"github.com/gofiber/fiber/v2"
)

// maxMediaBytes mirrors fiber.Config.BodyLimit; kept here so the handler
// can answer 413 with a JSON envelope instead of fiber's plain text.
const maxMediaBytes = 10 << 20

// mediaExtByType maps sniffed MIME types to the canonical stored extension.
// SVG is handled separately (sniffing cannot identify it reliably).
var mediaExtByType = map[string]string{
	"image/jpeg": ".jpg",
	"image/png":  ".png",
	"image/gif":  ".gif",
	"image/webp": ".webp",
}

// storedNameRx guards Serve/Delete: only ever touch files whose names the
// Upload handler could have produced (lowercase slug + known extension).
// This is the path-traversal firewall for the public GET route — anything
// containing slashes, dots-before-slash (..) or uppercase is rejected
// before it reaches the filesystem.
var storedNameRx = regexp.MustCompile(`^[a-z0-9][a-z0-9._-]{0,250}$`)

// MediaHandler serves images stored as plain files under an uploads
// directory inside the backend folder (MEDIA_DIR, git-ignored). Uploads
// are admin-authenticated; serving is public because landing-page <img>
// tags cannot attach Authorization headers.
type MediaHandler struct {
	dir string
}

// NewMediaHandler pins the storage directory. main.go is responsible for
// MkdirAll + writability checks at startup.
func NewMediaHandler(dir string) *MediaHandler {
	return &MediaHandler{dir: dir}
}

var mediaSlugRx = regexp.MustCompile(`[^a-z0-9]+`)

// sanitizeMediaBase turns an uploaded filename into a lowercase,
// dash-separated slug-safe basename (extension dropped; re-derived from
// the sniffed MIME type so a .jpg renamed from a PNG cannot lie).
func sanitizeMediaBase(original string) string {
	base := strings.ToLower(filepath.Base(original))
	base = strings.TrimSuffix(base, filepath.Ext(base))
	base = mediaSlugRx.ReplaceAllString(base, "-")
	base = strings.Trim(base, "-")
	if base == "" {
		base = "image"
	}
	if len(base) > 64 {
		base = base[:64]
	}
	return base
}

// detectMediaExt returns the stored extension for the sniffed content type,
// allowing SVG via extension + prefix check only (http.DetectContentType
// reports text/xml for SVG documents).
func detectMediaExt(sniffed []byte, declaredName string) (mime string, ext string) {
	detected := http.DetectContentType(sniffed)
	if ext, ok := mediaExtByType[detected]; ok {
		return detected, ext
	}
	if strings.EqualFold(filepath.Ext(declaredName), ".svg") {
		head := bytes.ToLower(sniffed[:min(len(sniffed), 512)])
		if bytes.Contains(head, []byte("<svg")) || bytes.Contains(head, []byte("<?xml")) {
			return "image/svg+xml", ".svg"
		}
	}
	return "", ""
}

// MediaUploadResponse is the POST /api/media result: the admin form stores
// the returned url in its image column.
type MediaUploadResponse struct {
	Filename    string `json:"filename"`
	URL         string `json:"url"`
	ContentType string `json:"content_type"`
	Size        int64  `json:"size"`
}

// Upload handles POST /api/media (multipart field "file"), writing the
// bytes to the uploads dir with a collision-safe unique name.
func (h *MediaHandler) Upload(c *fiber.Ctx) error {
	file, err := c.FormFile("file")
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "multipart field \"file\" is required",
		})
	}
	if file.Size > maxMediaBytes {
		return c.Status(fiber.StatusRequestEntityTooLarge).JSON(fiber.Map{
			"error": "image exceeds the 10 MB limit",
		})
	}

	opened, err := file.Open()
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "could not read uploaded file",
		})
	}
	defer opened.Close()

	data, err := io.ReadAll(io.LimitReader(opened, maxMediaBytes+1))
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "could not read uploaded file",
		})
	}
	if len(data) > maxMediaBytes {
		return c.Status(fiber.StatusRequestEntityTooLarge).JSON(fiber.Map{
			"error": "image exceeds the 10 MB limit",
		})
	}

	mime, ext := detectMediaExt(data, file.Filename)
	if ext == "" {
		return c.Status(fiber.StatusUnsupportedMediaType).JSON(fiber.Map{
			"error": "unsupported image type (allowed: jpeg, png, gif, webp, svg)",
		})
	}

	// Collision-safe unique filename: base.jpg, base-2.jpg, base-3.jpg…
	// O_EXCL makes create-else-fail atomic, so two concurrent uploads
	// can never interleave onto the same name. 100 attempts bounds
	// adversarial inputs with a graceful 409.
	base := sanitizeMediaBase(file.Filename)
	for i := 1; i <= 100; i++ {
		filename := base + ext
		if i > 1 {
			filename = base + "-" + strconv.Itoa(i) + ext
		}
		out, err := os.OpenFile(filepath.Join(h.dir, filename), os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0o644)
		if errors.Is(err, os.ErrExist) {
			continue
		}
		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"error": "failed to store image",
			})
		}
		if _, err := out.Write(data); err != nil {
			out.Close()
			os.Remove(filepath.Join(h.dir, filename))
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"error": "failed to store image",
			})
		}
		if err := out.Close(); err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"error": "failed to store image",
			})
		}
		return c.Status(fiber.StatusCreated).JSON(MediaUploadResponse{
			Filename:    filename,
			URL:         "/api/media/" + filename,
			ContentType: mime,
			Size:        int64(len(data)),
		})
	}
	return c.Status(fiber.StatusConflict).JSON(fiber.Map{
		"error": "too many files with the same name already uploaded",
	})
}

// resolveStoredName turns a URL filename into a checked absolute path, or
// "" when the name is malformed / tries to escape the uploads dir.
func (h *MediaHandler) resolveStoredName(name string) string {
	if !storedNameRx.MatchString(name) || strings.Contains(name, "..") {
		return ""
	}
	return filepath.Join(h.dir, name)
}

// Serve handles GET /api/media/:filename — public by design: plain <img>
// tags on the landing page cannot attach an Authorization header.
func (h *MediaHandler) Serve(c *fiber.Ctx) error {
	path := h.resolveStoredName(c.Params("filename"))
	if path == "" {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "media not found"})
	}
	data, err := os.ReadFile(path)
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "media not found"})
	}
	// Sniff per request (cheap, first 512 bytes) instead of trusting stored
	// extensions: files can be placed in the folder manually. SVG is the
	// known sniffing blind spot (detected as text/xml), keyed off the
	// validated .svg extension.
	if strings.HasSuffix(strings.ToLower(c.Params("filename")), ".svg") {
		c.Set(fiber.HeaderContentType, "image/svg+xml")
	} else {
		c.Set(fiber.HeaderContentType, http.DetectContentType(data))
	}
	// Uploaded bytes are untrusted: refuse MIME sniffing. Filenames never
	// get overwritten (uploads collide-guard), so caching is safe.
	c.Set(fiber.HeaderXContentTypeOptions, "nosniff")
	// An SVG opened directly (not via <img>) is a document that can run
	// script on this origin — where the admin token lives. Sandbox it:
	// no script, no external loads; inline styles keep SVGs rendering.
	c.Set(fiber.HeaderContentSecurityPolicy, "default-src 'none'; img-src data:; style-src 'unsafe-inline'; sandbox")
	c.Set(fiber.HeaderCacheControl, "public, max-age=3600")
	return c.Send(data)
}

// Delete handles DELETE /api/media/:filename (admin, content:delete).
func (h *MediaHandler) Delete(c *fiber.Ctx) error {
	name := c.Params("filename")
	path := h.resolveStoredName(name)
	if path == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid media filename"})
	}
	if err := os.Remove(path); err != nil {
		if os.IsNotExist(err) {
			return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "media not found"})
		}
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{"deleted": 1, "filename": name})
}
