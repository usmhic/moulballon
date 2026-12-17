// Package openapi embeds the API contract (openapi.yaml), served at /openapi.yaml
// and used to generate the web client's TypeScript types.
package openapi

import _ "embed"

// Spec is the OpenAPI 3.1 document.
//
//go:embed openapi.yaml
var Spec []byte
