package api

import (
	"fmt"
	"slices"
	"strings"
	"testing"

	"go.yaml.in/yaml/v3"

	"github.com/usmhic/moulballon/api/internal/config"
	"github.com/usmhic/moulballon/api/openapi"
)

type specOp struct {
	OperationID string            `yaml:"operationId"`
	Security    *[]map[string]any `yaml:"security"`
}

type specDoc struct {
	Paths map[string]map[string]yaml.Node `yaml:"paths"`
}

// TestOpenAPIContract keeps openapi.yaml and the route table in sync: every
// route is documented, every documented operation exists, and the declared
// security matches the route's access level.
func TestOpenAPIContract(t *testing.T) {
	var doc specDoc
	if err := yaml.Unmarshal(openapi.Spec, &doc); err != nil {
		t.Fatalf("openapi.yaml: %v", err)
	}
	s := New(Deps{Config: config.Config{JWTSecret: []byte("x")}})
	routes := map[string]Access{}
	for _, r := range s.Routes() {
		key := r.Method + " " + r.Path
		if _, dup := routes[key]; dup {
			t.Errorf("duplicate route %s", key)
		}
		routes[key] = r.Access
	}
	documented := map[string]bool{}
	ids := map[string]bool{}
	for path, item := range doc.Paths {
		for method, node := range item {
			if method == "parameters" {
				continue
			}
			var op specOp
			if err := node.Decode(&op); err != nil {
				t.Fatalf("%s %s: %v", method, path, err)
			}
			key := strings.ToUpper(method) + " " + path
			documented[key] = true
			if op.OperationID == "" || ids[op.OperationID] {
				t.Errorf("%s: missing or duplicate operationId %q", key, op.OperationID)
			}
			ids[op.OperationID] = true
			access, ok := routes[key]
			if !ok {
				t.Errorf("documented but not implemented: %s", key)
				continue
			}
			if got, want := securityOf(op.Security), wantSecurity(access); got != want {
				t.Errorf("%s: security is %s, route access needs %s", key, got, want)
			}
		}
	}
	var missing []string
	for key := range routes {
		if !documented[key] {
			missing = append(missing, key)
		}
	}
	slices.Sort(missing)
	for _, key := range missing {
		t.Errorf("implemented but not documented: %s", key)
	}
}

func securityOf(sec *[]map[string]any) string {
	switch {
	case sec == nil:
		return "bearer"
	case len(*sec) == 0:
		return "none"
	}
	var parts []string
	for _, req := range *sec {
		if len(req) == 0 {
			parts = append(parts, "anonymous")
		}
		for k := range req {
			parts = append(parts, k)
		}
	}
	slices.Sort(parts)
	if fmt.Sprint(parts) == "[anonymous bearer]" {
		return "optional"
	}
	return fmt.Sprint(parts)
}

func wantSecurity(a Access) string {
	switch a {
	case Public:
		return "none"
	case Optional:
		return "optional"
	}
	return "bearer"
}
