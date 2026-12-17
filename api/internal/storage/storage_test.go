package storage

import (
	"bytes"
	"context"
	"errors"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

// 1x1 PNG.
var png = []byte{0x89, 'P', 'N', 'G', '\r', '\n', 0x1a, '\n', 0, 0, 0, 0x0d, 'I', 'H', 'D', 'R', 0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0, 0x1f, 0x15, 0xc4, 0x89}

func TestReadImage(t *testing.T) {
	data, ct, ext, err := ReadImage(bytes.NewReader(png))
	if err != nil || ct != "image/png" || ext != ".png" || len(data) != len(png) {
		t.Fatalf("png rejected: %v %s %s", err, ct, ext)
	}
	if _, _, _, err := ReadImage(strings.NewReader("<svg onload=alert(1)>")); !errors.Is(err, ErrUnsupportedType) {
		t.Fatalf("svg must be rejected, got %v", err)
	}
	big := append(append([]byte{}, png...), make([]byte, MaxImageBytes)...)
	if _, _, _, err := ReadImage(bytes.NewReader(big)); err == nil {
		t.Fatal("oversized image accepted")
	}
}

func TestLocalStore(t *testing.T) {
	dir := t.TempDir()
	l := &Local{Dir: dir, BaseURL: "http://api/media"}
	key := NewKey("venues", ".png")
	url, err := l.Put(context.Background(), key, "image/png", png)
	if err != nil {
		t.Fatal(err)
	}
	if url != "http://api/media/"+key {
		t.Fatalf("url = %s", url)
	}
	if _, err := os.Stat(filepath.Join(dir, filepath.FromSlash(key))); err != nil {
		t.Fatal(err)
	}
	rec := httptest.NewRecorder()
	l.Handler().ServeHTTP(rec, httptest.NewRequest("GET", "/media/"+key, nil))
	if rec.Code != 200 || !strings.Contains(rec.Header().Get("Cache-Control"), "immutable") {
		t.Fatalf("serve failed: %d", rec.Code)
	}
	rec = httptest.NewRecorder()
	l.Handler().ServeHTTP(rec, httptest.NewRequest("GET", "/media/venues/", nil))
	if rec.Code != 404 {
		t.Fatal("directory listing must be disabled")
	}
	if _, err := l.Put(context.Background(), "../escape.png", "image/png", png); err == nil {
		t.Fatal("path traversal accepted")
	}
	if err := l.Delete(context.Background(), key); err != nil {
		t.Fatal(err)
	}
	if err := l.Delete(context.Background(), key); err != nil {
		t.Fatal("deleting a missing file must be a no-op")
	}
}
