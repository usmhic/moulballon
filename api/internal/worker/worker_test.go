package worker

import (
	"context"
	"io"
	"log/slog"
	"os"
	"testing"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/jackc/pgx/v5/stdlib"

	"github.com/usmhic/moulballon/api/internal/config"
	"github.com/usmhic/moulballon/api/internal/push"
	"github.com/usmhic/moulballon/api/internal/store"
	"github.com/usmhic/moulballon/api/migrations"
)

func TestRunOnce(t *testing.T) {
	dsn := os.Getenv("TEST_DATABASE_URL")
	if dsn == "" {
		t.Skip("TEST_DATABASE_URL not set")
	}
	ctx := context.Background()
	pool, err := pgxpool.New(ctx, dsn)
	if err != nil {
		t.Fatal(err)
	}
	defer pool.Close()
	db := stdlib.OpenDBFromPool(pool)
	defer db.Close()
	if err := migrations.Run(ctx, db, "up"); err != nil {
		t.Fatal(err)
	}
	log := slog.New(slog.NewTextHandler(io.Discard, nil))
	w := &Worker{Store: store.New(pool), Pusher: push.New(config.PushConfig{Driver: "log"}, log), Log: log}
	if err := w.RunOnce(ctx); err != nil {
		t.Fatal(err)
	}
}
