package domain

import (
	"net/mail"
	"regexp"
	"strings"
	"unicode/utf8"
)

// Problems collects field-level validation errors (field -> message code).
type Problems map[string]string

// Check records msg for field when ok is false (first problem per field wins).
func (p Problems) Check(ok bool, field, msg string) {
	if !ok {
		if _, exists := p[field]; !exists {
			p[field] = msg
		}
	}
}

// OK reports whether no problems were recorded.
func (p Problems) OK() bool { return len(p) == 0 }

// Validation message codes. Clients translate these.
const (
	MsgRequired = "required"
	MsgInvalid  = "invalid"
	MsgTooShort = "too_short"
	MsgTooLong  = "too_long"
	MsgRange    = "out_of_range"
)

// ValidEmail reports whether s is a plausible e-mail address.
func ValidEmail(s string) bool {
	if len(s) > 254 {
		return false
	}
	a, err := mail.ParseAddress(s)
	return err == nil && a.Address == s && strings.Contains(s, "@")
}

// ValidPassword enforces a minimum password policy (length-based, NIST 800-63B style).
func ValidPassword(s string) bool {
	n := utf8.RuneCountInString(s)
	return n >= 8 && n <= 128
}

// LenBetween reports whether the rune length of s is within [min, max].
func LenBetween(s string, min, max int) bool {
	n := utf8.RuneCountInString(strings.TrimSpace(s))
	return n >= min && n <= max
}

var phoneRe = regexp.MustCompile(`^\+?[0-9 ]{8,20}$`)

// ValidPhone accepts international (+212 6..) or local (06..) numbers.
func ValidPhone(s string) bool { return phoneRe.MatchString(s) }

// ValidLatLng reports whether coordinates are valid WGS84.
func ValidLatLng(lat, lng float64) bool {
	return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180 && !(lat == 0 && lng == 0)
}
