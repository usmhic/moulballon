// Package migrations embeds the SQL schema migrations so the API binary is
// self-contained: `moulballon migrate` and MIGRATE_ON_START both use this FS.
package migrations

import (
	"context"
	"database/sql"
	"embed"
	"fmt"
	"log"
	"os"

	"github.com/pressly/goose/v3"
)

// FS holds every goose migration file in this directory.
//
//go:embed *.sql
var FS embed.FS

// Run applies a goose command: up, down, status or version.
func Run(ctx context.Context, db *sql.DB, cmd string) error {
	goose.SetBaseFS(FS)
	goose.SetLogger(goose.NopLogger())
	if err := goose.SetDialect("postgres"); err != nil {
		return err
	}
	switch cmd {
	case "up":
		return goose.UpContext(ctx, db, ".")
	case "down":
		return goose.DownContext(ctx, db, ".")
	case "status":
		goose.SetLogger(log.New(os.Stdout, "", 0))
		return goose.StatusContext(ctx, db, ".")
	case "version":
		v, err := goose.GetDBVersionContext(ctx, db)
		if err == nil {
			fmt.Println(v)
		}
		return err
	}
	return fmt.Errorf("unknown migrate command %q (up, down, status, version)", cmd)
}
