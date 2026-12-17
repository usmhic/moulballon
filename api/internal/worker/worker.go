// Package worker runs Moul Ballon's background jobs. Every job is safe to run
// on several replicas at once: work is claimed with UPDATE ... RETURNING or
// SKIP LOCKED, and recurring games are idempotent per (schedule, start time).
package worker

import (
	"context"
	"log/slog"
	"time"

	"github.com/usmhic/moulballon/api/internal/api"
	"github.com/usmhic/moulballon/api/internal/domain"
	"github.com/usmhic/moulballon/api/internal/push"
	"github.com/usmhic/moulballon/api/internal/store"
)

// Worker periodically runs maintenance and delivery jobs.
type Worker struct {
	Store  *store.Store
	Pusher push.Pusher
	Log    *slog.Logger
	Now    func() time.Time
}

type job struct {
	name  string
	every time.Duration
	run   func(context.Context) error
}

func (w *Worker) jobs() []job {
	return []job{
		{"push", 5 * time.Second, w.deliverPushes},
		{"expire-unpaid-bookings", time.Minute, w.expireBookings},
		{"game-reminders", time.Minute, w.remindGames},
		{"complete-past", 5 * time.Minute, w.completePast},
		{"materialize-schedules", 15 * time.Minute, w.materializeSchedules},
		{"cleanup-tokens", time.Hour, func(ctx context.Context) error { return w.Store.CleanupTokens(ctx) }},
	}
}

// Run starts every job and blocks until ctx is cancelled.
func (w *Worker) Run(ctx context.Context) {
	if w.Now == nil {
		w.Now = time.Now
	}
	done := make(chan struct{})
	jobs := w.jobs()
	for _, j := range jobs {
		go func() {
			defer func() { done <- struct{}{} }()
			w.loop(ctx, j)
		}()
	}
	for range jobs {
		<-done
	}
}

// RunOnce runs every job a single time (used by tests and `moulballon worker --once`).
func (w *Worker) RunOnce(ctx context.Context) error {
	if w.Now == nil {
		w.Now = time.Now
	}
	for _, j := range w.jobs() {
		if err := j.run(ctx); err != nil {
			return err
		}
	}
	return nil
}

func (w *Worker) loop(ctx context.Context, j job) {
	t := time.NewTicker(j.every)
	defer t.Stop()
	for {
		runCtx, cancel := context.WithTimeout(ctx, j.every+30*time.Second)
		if err := j.run(runCtx); err != nil && ctx.Err() == nil {
			w.Log.ErrorContext(ctx, "worker job failed", "job", j.name, "err", err)
		}
		cancel()
		select {
		case <-ctx.Done():
			return
		case <-t.C:
		}
	}
}

func (w *Worker) deliverPushes(ctx context.Context) error {
	for {
		jobs, err := w.Store.ClaimPushJobs(ctx, 100)
		if err != nil {
			return err
		}
		for _, j := range jobs {
			if len(j.Tokens) == 0 {
				continue
			}
			if err := w.Pusher.Push(ctx, j); err != nil {
				// Push is best effort: the notification stays visible in the app.
				w.Log.WarnContext(ctx, "push failed", "notification", j.NotificationID, "err", err)
			}
		}
		if len(jobs) < 100 {
			return nil
		}
	}
}

func (w *Worker) expireBookings(ctx context.Context) error {
	ids, err := w.Store.ExpireStaleBookings(ctx, api.PaymentWindow+5*time.Minute)
	if len(ids) > 0 {
		w.Log.InfoContext(ctx, "expired unpaid bookings", "count", len(ids))
	}
	return err
}

func (w *Worker) remindGames(ctx context.Context) error {
	games, err := w.Store.ClaimGameReminders(ctx, 2*time.Hour)
	if err != nil {
		return err
	}
	for _, g := range games {
		ids, err := w.Store.ParticipantIDs(ctx, g.ID, domain.ParticipantJoined)
		if err != nil {
			return err
		}
		data := map[string]any{"gameId": g.ID, "title": g.Title, "startsAt": g.StartsAt}
		if err := w.Store.Notify(ctx, domain.NotifyGameReminder, data, ids...); err != nil {
			return err
		}
	}
	return nil
}

func (w *Worker) completePast(ctx context.Context) error {
	if _, err := w.Store.CompletePastBookings(ctx); err != nil {
		return err
	}
	_, err := w.Store.CompletePastGames(ctx)
	return err
}

func (w *Worker) materializeSchedules(ctx context.Context) error {
	list, err := w.Store.ActiveSchedules(ctx)
	if err != nil {
		return err
	}
	for _, sc := range list {
		if err := api.MaterializeSchedule(ctx, w.Store, sc, w.Now()); err != nil {
			w.Log.ErrorContext(ctx, "materialize schedule", "schedule", sc.ID, "err", err)
		}
	}
	return nil
}
