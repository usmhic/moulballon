// Package httpx contains the small HTTP toolkit used by the API: typed errors,
// JSON encoding/decoding, query parsing and middleware.
package httpx

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/google/uuid"
)

// Error is an error with an HTTP status and a stable machine-readable code.
type Error struct {
	Status  int               `json:"-"`
	Code    string            `json:"code"`
	Message string            `json:"message"`
	Fields  map[string]string `json:"fields,omitempty"`
}

// Error implements the error interface as "code: message".
func (e *Error) Error() string { return e.Code + ": " + e.Message }

// BadRequest is a 400 error for a request the API cannot read.
func BadRequest(msg string) *Error { return &Error{Status: 400, Code: "bad_request", Message: msg} }

// Unauthorized is a 401 error for a request without a valid access token.
func Unauthorized() *Error {
	return &Error{Status: 401, Code: "unauthorized", Message: "authentication required"}
}

// Forbidden is a 403 error for a signed-in user who may not do this.
func Forbidden() *Error {
	return &Error{Status: 403, Code: "forbidden", Message: "you are not allowed to do this"}
}

// NotFound is a 404 error; what names the missing thing, e.g. "venue".
func NotFound(what string) *Error {
	return &Error{Status: 404, Code: "not_found", Message: what + " not found"}
}

// Conflict is a 409 error with a specific code, e.g. a slot already taken.
func Conflict(code, msg string) *Error { return &Error{Status: 409, Code: code, Message: msg} }

// Unprocessable is a 422 error for a request that is valid but breaks a rule.
func Unprocessable(code, msg string) *Error {
	return &Error{Status: 422, Code: code, Message: msg}
}

// TooManyRequests is a 429 error from the rate limiter.
func TooManyRequests() *Error {
	return &Error{Status: 429, Code: "rate_limited", Message: "too many requests, slow down"}
}

// Validation builds a 422 error from field problems; nil when there are none.
func Validation(fields map[string]string) error {
	if len(fields) == 0 {
		return nil
	}
	return &Error{Status: 422, Code: "validation_failed", Message: "some fields are invalid", Fields: fields}
}

// HandlerFunc is an http handler that may return an error.
type HandlerFunc func(w http.ResponseWriter, r *http.Request) error

// Wrap adapts a HandlerFunc into an http.Handler that renders returned errors.
func Wrap(log *slog.Logger, h HandlerFunc) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if err := h(w, r); err != nil {
			WriteError(log, w, r, err)
		}
	})
}

// WriteError renders err as a JSON error body.
func WriteError(log *slog.Logger, w http.ResponseWriter, r *http.Request, err error) {
	var he *Error
	if !errors.As(err, &he) {
		var mbe *http.MaxBytesError
		if errors.As(err, &mbe) {
			he = &Error{Status: 413, Code: "payload_too_large", Message: "request body is too large"}
		} else if unstorable(err) {
			he = BadRequest("a value is out of range or not valid text")
		} else {
			log.ErrorContext(r.Context(), "internal error", "err", err, "method", r.Method, "path", r.URL.Path,
				"request_id", RequestID(r.Context()))
			he = &Error{Status: 500, Code: "internal", Message: "something went wrong"}
		}
	}
	JSON(w, he.Status, map[string]any{"error": he})
}

// unstorable tells whether the database refused a value it cannot hold: text with a NUL or
// bytes that are not UTF-8 (22021), or a number out of range (22003). The client sent it.
func unstorable(err error) bool {
	var se interface{ SQLState() string }
	if !errors.As(err, &se) {
		return false
	}
	return se.SQLState() == "22021" || se.SQLState() == "22003"
}

// JSON writes v as a JSON response.
func JSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	if v != nil {
		_ = json.NewEncoder(w).Encode(v)
	}
}

// NoContent writes a 204.
func NoContent(w http.ResponseWriter) { w.WriteHeader(http.StatusNoContent) }

// Decode reads a JSON body (max 1 MiB) into dst, rejecting unknown fields.
func Decode(r *http.Request, dst any) error {
	if ct := r.Header.Get("Content-Type"); ct != "" && !strings.HasPrefix(ct, "application/json") {
		return &Error{Status: 415, Code: "unsupported_media_type", Message: "expected application/json"}
	}
	dec := json.NewDecoder(http.MaxBytesReader(nil, r.Body, 1<<20))
	dec.DisallowUnknownFields()
	if err := dec.Decode(dst); err != nil {
		var mbe *http.MaxBytesError
		if errors.As(err, &mbe) {
			return &Error{Status: 413, Code: "payload_too_large", Message: "request body is too large"}
		}
		if errors.Is(err, io.EOF) {
			return BadRequest("request body is empty")
		}
		return BadRequest("invalid JSON: " + err.Error())
	}
	if dec.More() {
		return BadRequest("request body must contain a single JSON object")
	}
	return nil
}

// PathUUID parses a UUID path parameter.
func PathUUID(r *http.Request, name string) (uuid.UUID, error) {
	id, err := uuid.Parse(r.PathValue(name))
	if err != nil {
		return uuid.Nil, NotFound(name)
	}
	return id, nil
}

// Query wraps URL query parsing and accumulates errors.
type Query struct {
	r      *http.Request
	errors map[string]string
}

// NewQuery creates a query reader for r.
func NewQuery(r *http.Request) *Query { return &Query{r: r, errors: map[string]string{}} }

// Str returns a trimmed string parameter.
func (q *Query) Str(name string) string { return strings.TrimSpace(q.r.URL.Query().Get(name)) }

// Float returns an optional float parameter.
func (q *Query) Float(name string) *float64 {
	s := q.Str(name)
	if s == "" {
		return nil
	}
	f, err := strconv.ParseFloat(s, 64)
	if err != nil {
		q.errors[name] = "invalid"
		return nil
	}
	return &f
}

// Int returns an integer parameter clamped to [min, max], or def.
func (q *Query) Int(name string, def, min, max int) int {
	s := q.Str(name)
	if s == "" {
		return def
	}
	n, err := strconv.Atoi(s)
	if err != nil || n < min || n > max {
		q.errors[name] = "out_of_range"
		return def
	}
	return n
}

// Time returns an optional RFC 3339 time parameter.
func (q *Query) Time(name string) *time.Time {
	s := q.Str(name)
	if s == "" {
		return nil
	}
	t, err := time.Parse(time.RFC3339, s)
	if err != nil {
		q.errors[name] = "invalid"
		return nil
	}
	return &t
}

// UUID returns an optional UUID parameter.
func (q *Query) UUID(name string) *uuid.UUID {
	s := q.Str(name)
	if s == "" {
		return nil
	}
	id, err := uuid.Parse(s)
	if err != nil {
		q.errors[name] = "invalid"
		return nil
	}
	return &id
}

// OneOf returns a parameter restricted to allowed values ("" when absent).
func (q *Query) OneOf(name string, allowed ...string) string {
	s := q.Str(name)
	if s == "" {
		return ""
	}
	for _, a := range allowed {
		if s == a {
			return s
		}
	}
	q.errors[name] = "invalid"
	return ""
}

// Page returns limit/offset pagination parameters.
func (q *Query) Page() (limit, offset int) {
	return q.Int("limit", 20, 1, 100), q.Int("offset", 0, 0, 100000)
}

// Err returns a validation error if any parameter was invalid.
func (q *Query) Err() error {
	if len(q.errors) == 0 {
		return nil
	}
	return &Error{Status: 400, Code: "invalid_query", Message: fmt.Sprintf("%d invalid query parameter(s)", len(q.errors)), Fields: q.errors}
}
