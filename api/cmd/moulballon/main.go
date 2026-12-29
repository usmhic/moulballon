// Command moulballon is the Moul Ballon API server.
//
//	moulballon serve          run the HTTP API (and the worker unless WORKER_ENABLED=false)
//	moulballon worker         run only the background worker
//	moulballon migrate [cmd]  apply database migrations: up (default), down, status, version
//	moulballon seed           load demo data (development only)
//	moulballon admin <email>  make an existing account an admin
//	moulballon healthcheck    exit 0 when the local API answers /healthz (container probes)
//	moulballon version        print the build version
package main

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	// Bundle the time zone database: games and bookings are scheduled in
	// Africa/Casablanca, and minimal container images ship without zoneinfo.
	_ "time/tzdata"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/jackc/pgx/v5/stdlib"

	"github.com/usmhic/moulballon/api/internal/api"
	"github.com/usmhic/moulballon/api/internal/config"
	"github.com/usmhic/moulballon/api/internal/domain"
	"github.com/usmhic/moulballon/api/internal/mail"
	"github.com/usmhic/moulballon/api/internal/payments"
	"github.com/usmhic/moulballon/api/internal/push"
	"github.com/usmhic/moulballon/api/internal/seed"
	"github.com/usmhic/moulballon/api/internal/storage"
	"github.com/usmhic/moulballon/api/internal/store"
	"github.com/usmhic/moulballon/api/internal/worker"
	"github.com/usmhic/moulballon/api/migrations"
)

// version is set at build time: -ldflags "-X main.version=v1.2.3".
var version = "dev"

func main() {
	if err := run(os.Args[1:]); err != nil {
		fmt.Fprintln(os.Stderr, "moulballon:", err)
		os.Exit(1)
	}
}

func run(args []string) error {
	cmd := "serve"
	if len(args) > 0 {
		cmd, args = args[0], args[1:]
	}
	switch cmd {
	case "version", "--version", "-v":
		fmt.Println(version)
		return nil
	case "healthcheck":
		return healthcheck()
	case "help", "--help", "-h":
		fmt.Println(strings.TrimSpace(usage))
		return nil
	}

	cfg, err := config.Load()
	if err != nil {
		return fmt.Errorf("configuration: %w", err)
	}
	log := newLogger(cfg)
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	switch cmd {
	case "migrate":
		sub := "up"
		if len(args) > 0 {
			sub = args[0]
		}
		return migrate(ctx, cfg, sub)
	case "serve":
		return serve(ctx, cfg, log)
	case "worker":
		pool, err := connect(ctx, cfg)
		if err != nil {
			return err
		}
		defer pool.Close()
		w := &worker.Worker{Store: store.New(pool), Pusher: push.New(cfg.Push, log), Log: log}
		if len(args) > 0 && args[0] == "--once" {
			return w.RunOnce(ctx)
		}
		log.Info("worker started")
		w.Run(ctx)
		return nil
	case "seed":
		if cfg.IsProduction() {
			return errors.New("refusing to seed demo data in production")
		}
		pool, err := connect(ctx, cfg)
		if err != nil {
			return err
		}
		defer pool.Close()
		return seed.Run(ctx, store.New(pool), log)
	case "admin":
		if len(args) != 1 {
			return errors.New("usage: moulballon admin <email>")
		}
		pool, err := connect(ctx, cfg)
		if err != nil {
			return err
		}
		defer pool.Close()
		return makeAdmin(ctx, store.New(pool), args[0])
	}
	return fmt.Errorf("unknown command %q\n\n%s", cmd, strings.TrimSpace(usage))
}

const usage = `
usage: moulballon <command>

commands:
  serve        run the HTTP API (default)
  worker       run only the background worker (add --once to run each job once)
  migrate      apply migrations: up (default), down, status, version
  seed         load demo data (not allowed in production)
  admin        make the account with this e-mail an admin
  healthcheck  probe the local API's /healthz
  version      print the version
`

// makeAdmin gives an existing account the admin panel.
func makeAdmin(ctx context.Context, st *store.Store, email string) error {
	u, err := st.UserByEmail(ctx, strings.TrimSpace(email))
	if errors.Is(err, store.ErrNotFound) {
		return errors.New("no account uses this e-mail; sign up on the website first")
	}
	if err != nil {
		return err
	}
	if err := st.SetRole(ctx, u.ID, domain.RoleAdmin); err != nil {
		return err
	}
	fmt.Println(u.Email, "is now an admin")
	return nil
}

func newLogger(cfg config.Config) *slog.Logger {
	var level slog.Level
	if err := level.UnmarshalText([]byte(cfg.LogLevel)); err != nil {
		level = slog.LevelInfo
	}
	opts := &slog.HandlerOptions{Level: level}
	var h slog.Handler = slog.NewTextHandler(os.Stdout, opts)
	if cfg.LogFormat == "json" {
		h = slog.NewJSONHandler(os.Stdout, opts)
	}
	return slog.New(h).With("service", "moulballon-api", "version", version)
}

func connect(ctx context.Context, cfg config.Config) (*pgxpool.Pool, error) {
	pc, err := pgxpool.ParseConfig(cfg.DatabaseURL)
	if err != nil {
		return nil, fmt.Errorf("DATABASE_URL: %w", err)
	}
	pc.ConnConfig.RuntimeParams["timezone"] = "UTC"
	pc.ConnConfig.RuntimeParams["application_name"] = "moulballon-api"
	pool, err := pgxpool.NewWithConfig(ctx, pc)
	if err != nil {
		return nil, err
	}
	// Wait for the database (it may still be starting next to us in compose).
	deadline := time.Now().Add(30 * time.Second)
	for {
		pingCtx, cancel := context.WithTimeout(ctx, 3*time.Second)
		err = pool.Ping(pingCtx)
		cancel()
		if err == nil {
			return pool, nil
		}
		if time.Now().After(deadline) || ctx.Err() != nil {
			pool.Close()
			return nil, fmt.Errorf("database unreachable: %w", err)
		}
		time.Sleep(time.Second)
	}
}

func migrate(ctx context.Context, cfg config.Config, sub string) error {
	pool, err := connect(ctx, cfg)
	if err != nil {
		return err
	}
	defer pool.Close()
	db := stdlib.OpenDBFromPool(pool)
	defer db.Close()
	return migrations.Run(ctx, db, sub)
}

func serve(ctx context.Context, cfg config.Config, log *slog.Logger) error {
	pool, err := connect(ctx, cfg)
	if err != nil {
		return err
	}
	defer pool.Close()
	if cfg.MigrateOnStart {
		db := stdlib.OpenDBFromPool(pool)
		err := migrations.Run(ctx, db, "up")
		_ = db.Close()
		if err != nil {
			return fmt.Errorf("migrations: %w", err)
		}
		log.Info("database migrated")
	}
	media, err := storage.New(cfg.Storage, cfg.PublicURL)
	if err != nil {
		return fmt.Errorf("storage: %w", err)
	}
	st := store.New(pool)
	srv := api.New(api.Deps{
		Config:   cfg,
		Log:      log,
		Store:    st,
		Storage:  media,
		Mail:     mail.New(cfg.SMTP, log),
		Payments: payments.New(cfg.Payments, cfg.PublicURL, cfg.JWTSecret),
	})

	if cfg.WorkerEnabled {
		w := &worker.Worker{Store: st, Pusher: push.New(cfg.Push, log), Log: log}
		go w.Run(ctx)
	}

	httpServer := &http.Server{
		Addr:              cfg.HTTPAddr,
		Handler:           srv.Handler(),
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       60 * time.Second,
		WriteTimeout:      60 * time.Second,
		IdleTimeout:       120 * time.Second,
		MaxHeaderBytes:    1 << 16,
	}
	errc := make(chan error, 1)
	go func() {
		log.Info("listening", "addr", cfg.HTTPAddr, "env", cfg.Env, "payments", cfg.Payments.Provider)
		errc <- httpServer.ListenAndServe()
	}()
	select {
	case err := <-errc:
		return err
	case <-ctx.Done():
	}
	log.Info("shutting down")
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
	defer cancel()
	return httpServer.Shutdown(shutdownCtx)
}

func healthcheck() error {
	addr := os.Getenv("HTTP_ADDR")
	if addr == "" {
		addr = ":8080"
	}
	if strings.HasPrefix(addr, ":") {
		addr = "127.0.0.1" + addr
	}
	client := &http.Client{Timeout: 3 * time.Second}
	// The address comes from the server's own configuration, not from a request.
	res, err := client.Get("http://" + addr + "/healthz") //nolint:gosec // G704: see above
	if err != nil {
		return err
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		return fmt.Errorf("healthz returned %d", res.StatusCode)
	}
	return nil
}
