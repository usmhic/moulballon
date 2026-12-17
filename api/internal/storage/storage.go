// Package storage persists uploaded media (venue photos, avatars) on the local
// disk or in any S3-compatible object store (Garage, SeaweedFS, Ceph, AWS, R2...).
package storage

import (
	"bytes"
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/minio/minio-go/v7"
	"github.com/minio/minio-go/v7/pkg/credentials"

	"github.com/usmhic/moulballon/api/internal/config"
)

// MaxImageBytes is the largest accepted upload.
const MaxImageBytes = 5 << 20

// ErrUnsupportedType is returned for files that are not JPEG, PNG or WebP images.
var ErrUnsupportedType = errors.New("storage: only JPEG, PNG and WebP images are accepted")

// Store saves and deletes objects and returns their public URL.
type Store interface {
	Put(ctx context.Context, key string, contentType string, data []byte) (url string, err error)
	Delete(ctx context.Context, key string) error
}

// New builds the configured store. publicURL is the API base URL (for local files).
func New(cfg config.StorageConfig, publicURL string) (Store, error) {
	switch cfg.Driver {
	case "s3":
		return newS3(cfg)
	default:
		if err := os.MkdirAll(cfg.LocalDir, 0o755); err != nil { //nolint:gosec // public media must be readable by the web server
			return nil, err
		}
		return &Local{Dir: cfg.LocalDir, BaseURL: publicURL + "/media"}, nil
	}
}

// ReadImage reads an upload, enforcing the size limit and sniffing the real type.
func ReadImage(r io.Reader) (data []byte, contentType, ext string, err error) {
	data, err = io.ReadAll(io.LimitReader(r, MaxImageBytes+1))
	if err != nil {
		return nil, "", "", err
	}
	if len(data) > MaxImageBytes {
		return nil, "", "", fmt.Errorf("storage: image larger than %d MB", MaxImageBytes>>20)
	}
	switch ct := http.DetectContentType(data); ct {
	case "image/jpeg":
		return data, ct, ".jpg", nil
	case "image/png":
		return data, ct, ".png", nil
	case "image/webp":
		return data, ct, ".webp", nil
	default:
		return nil, "", "", ErrUnsupportedType
	}
}

// NewKey builds a unique, unguessable object key under prefix.
func NewKey(prefix, ext string) string {
	b := make([]byte, 12)
	_, _ = rand.Read(b)
	return fmt.Sprintf("%s/%s/%s%s", prefix, time.Now().UTC().Format("2006/01"), hex.EncodeToString(b), ext)
}

// Local stores files on disk; the API serves them under /media/.
type Local struct {
	Dir     string
	BaseURL string
}

func (l *Local) path(key string) (string, error) {
	clean := filepath.Clean(filepath.FromSlash(key))
	if strings.HasPrefix(clean, "..") || filepath.IsAbs(clean) {
		return "", errors.New("storage: invalid key")
	}
	return filepath.Join(l.Dir, clean), nil
}

// Put writes a file.
func (l *Local) Put(_ context.Context, key, _ string, data []byte) (string, error) {
	p, err := l.path(key)
	if err != nil {
		return "", err
	}
	if err := os.MkdirAll(filepath.Dir(p), 0o755); err != nil { //nolint:gosec // public media
		return "", err
	}
	if err := os.WriteFile(p, data, 0o644); err != nil { //nolint:gosec // public media
		return "", err
	}
	return l.BaseURL + "/" + key, nil
}

// Delete removes a file (missing files are ignored).
func (l *Local) Delete(_ context.Context, key string) error {
	p, err := l.path(key)
	if err != nil {
		return err
	}
	if err := os.Remove(p); err != nil && !errors.Is(err, os.ErrNotExist) {
		return err
	}
	return nil
}

// Handler serves stored files with long-lived caching (keys are immutable).
func (l *Local) Handler() http.Handler {
	fs := http.StripPrefix("/media/", http.FileServer(http.Dir(l.Dir)))
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if strings.HasSuffix(r.URL.Path, "/") {
			http.NotFound(w, r)
			return
		}
		w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
		fs.ServeHTTP(w, r)
	})
}

// S3 stores objects in an S3-compatible bucket.
type S3 struct {
	client    *minio.Client
	bucket    string
	publicURL string
}

func newS3(cfg config.StorageConfig) (*S3, error) {
	client, err := minio.New(cfg.S3Endpoint, &minio.Options{
		Creds:  credentials.NewStaticV4(cfg.S3AccessKey, cfg.S3SecretKey, ""),
		Secure: cfg.S3UseSSL,
		Region: cfg.S3Region,
	})
	if err != nil {
		return nil, err
	}
	public := cfg.S3PublicURL
	if public == "" {
		scheme := "https"
		if !cfg.S3UseSSL {
			scheme = "http"
		}
		public = fmt.Sprintf("%s://%s/%s", scheme, cfg.S3Endpoint, cfg.S3Bucket)
	}
	return &S3{client: client, bucket: cfg.S3Bucket, publicURL: public}, nil
}

// Put uploads an object.
func (s *S3) Put(ctx context.Context, key, contentType string, data []byte) (string, error) {
	_, err := s.client.PutObject(ctx, s.bucket, key, bytes.NewReader(data), int64(len(data)), minio.PutObjectOptions{
		ContentType:  contentType,
		CacheControl: "public, max-age=31536000, immutable",
	})
	if err != nil {
		return "", err
	}
	return s.publicURL + "/" + key, nil
}

// Delete removes an object.
func (s *S3) Delete(ctx context.Context, key string) error {
	return s.client.RemoveObject(ctx, s.bucket, key, minio.RemoveObjectOptions{})
}
