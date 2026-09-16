package handlers

import (
	"bytes"
	"io"
	"net/http"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"

	"github.com/gofiber/fiber/v2"

	"backend/internal/models"
	"backend/internal/repository"
)

// maxMediaBytes mirrors fiber.Config.BodyLimit; kept here so the
// handler can answer 413 with a JSON envelope instead of fiber's plain text.
const maxMediaBytes = 10 << 20

// mediaExtByType maps sniffed MIME types to the canonical stored extension.
// SVG is handled separately (sniffing cannot identify it reliably).
var mediaExtByType = map[string]string{
	"image/jpeg": ".jpg",
	"image/png":  ".png",
	"image/gif":  ".gif",
	"image/webp": ".webp",
}

// MediaHandler serves uploaded images stored as blobs in Postgres:
// admin uploads (auth + content:write), public serving for <img> tags
// (no auth — the landing page embeds them), admin delete.
type MediaHandler struct {
	mediaRepo *repository.MediaRepository
}

// NewMediaHandler wires the dependencies.
func NewMediaHandler(mediaRepo *repository.MediaRepository) *MediaHandler {
	return &MediaHandler{mediaRepo: mediaRepo}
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
	ID          uint   `json:"id"`
	Filename    string `json:"filename"`
	URL         string `json:"url"`
	ContentType string `json:"content_type"`
	Size        int64  `json:"size"`
}

// Upload handles POST /api/media (multipart field "file").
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

	// Collision-safe unique filename: base.jpg, base-2.jpg, base-3.jpg, ...
	// Loop terminates because an INSERT race surfacing later is still blocked
	// by the unique index; 100 covers adversarial inputs with graceful 409.
	base := sanitizeMediaBase(file.Filename)
	filename := base + ext
	for i := 2; ; i++ {
		taken, err := h.mediaRepo.Exists(filename)
		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
		}
		if !taken {
			break
		}
		if i > 100 {
			return c.Status(fiber.StatusConflict).JSON(fiber.Map{
				"error": "too many files with the same name already uploaded",
			})
		}
		filename = base + "-" + strconv.Itoa(i) + ext
	}

	media := &models.Media{
		Filename:    filename,
		ContentType: mime,
		Size:        int64(len(data)),
		Data:        data,
	}
	if err := h.mediaRepo.Create(media); err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "failed to store image",
		})
	}

	return c.Status(fiber.StatusCreated).JSON(MediaUploadResponse{
		ID:          media.ID,
		Filename:    media.Filename,
		URL:         "/api/media/" + media.Filename,
		ContentType: media.ContentType,
		Size:        media.Size,
	})
}

// Serve handles GET /api/media/:filename — public by design: plain <img>
// tags on the landing page cannot attach an Authorization header.
func (h *MediaHandler) Serve(c *fiber.Ctx) error {
	media, err := h.mediaRepo.FindByFilename(c.Params("filename"))
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	if media == nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "media not found"})
	}
	c.Set(fiber.HeaderContentType, media.ContentType)
	// Blobs are untrusted admin uploads: refuse MIME sniffing. One hour of
	// cache is safe even after replacement because filenames collide-guard
	// against overwriting (uploads never reuse a name).
	c.Set(fiber.HeaderXContentTypeOptions, "nosniff")
	c.Set(fiber.HeaderCacheControl, "public, max-age=3600")
	return c.Send(media.Data)
}

// Delete handles DELETE /api/media/:id (admin, content:delete).
func (h *MediaHandler) Delete(c *fiber.Ctx) error {
	id, err := strconv.Atoi(c.Params("id"))
	if err != nil || id <= 0 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid media id"})
	}
	media, err := h.mediaRepo.FindByID(uint(id))
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	if media == nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "media not found"})
	}
	if err := h.mediaRepo.Delete(media.ID); err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{"deleted": 1, "filename": media.Filename})
}
