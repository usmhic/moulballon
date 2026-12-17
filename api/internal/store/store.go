// Package store is the PostgreSQL data access layer. Queries are hand-written
// SQL executed through pgx; rows are mapped onto domain types by column name.
package store

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

// Sentinel errors returned by the store; the API maps them to HTTP errors.
var (
	ErrNotFound       = errors.New("store: not found")
	ErrEmailTaken     = errors.New("store: email already registered")
	ErrSlotTaken      = errors.New("store: slot already booked")
	ErrInvalidToken   = errors.New("store: invalid or expired token")
	ErrTokenReuse     = errors.New("store: refresh token reuse detected")
	ErrGameFull       = errors.New("store: game is full")
	ErrGameClosed     = errors.New("store: game is not open for joining")
	ErrAlreadyJoined  = errors.New("store: already participating")
	ErrNotInvited     = errors.New("store: invitation required")
	ErrNotMember      = errors.New("store: not a group member")
	ErrAlreadyMember  = errors.New("store: already a member")
	ErrAlreadyInvited = errors.New("store: already invited")
	ErrOrganizerLeave = errors.New("store: organizer cannot leave their own game")
	ErrHasBookings    = errors.New("store: resource has bookings")
)

// DBTX is satisfied by both *pgxpool.Pool and pgx.Tx.
type DBTX interface {
	Exec(ctx context.Context, sql string, args ...any) (pgconn.CommandTag, error)
	Query(ctx context.Context, sql string, args ...any) (pgx.Rows, error)
	QueryRow(ctx context.Context, sql string, args ...any) pgx.Row
}

// Store executes queries against PostgreSQL.
type Store struct {
	db   DBTX
	pool *pgxpool.Pool
}

// New creates a Store backed by a connection pool.
func New(pool *pgxpool.Pool) *Store { return &Store{db: pool, pool: pool} }

// Pool returns the underlying pool.
func (s *Store) Pool() *pgxpool.Pool { return s.pool }

// InTx runs fn inside a transaction (re-using the current one when nested).
func (s *Store) InTx(ctx context.Context, fn func(tx *Store) error) error {
	if _, ok := s.db.(pgx.Tx); ok {
		return fn(s)
	}
	return pgx.BeginFunc(ctx, s.pool, func(tx pgx.Tx) error {
		return fn(&Store{db: tx, pool: s.pool})
	})
}

// Ping checks database connectivity.
func (s *Store) Ping(ctx context.Context) error { return s.pool.Ping(ctx) }

func many[T any](ctx context.Context, db DBTX, sql string, args ...any) ([]T, error) {
	rows, err := db.Query(ctx, sql, args...)
	if err != nil {
		return nil, err
	}
	out, err := pgx.CollectRows(rows, pgx.RowToStructByNameLax[T])
	if err != nil {
		return nil, err
	}
	if out == nil {
		out = []T{}
	}
	return out, nil
}

func one[T any](ctx context.Context, db DBTX, sql string, args ...any) (T, error) {
	rows, err := db.Query(ctx, sql, args...)
	if err != nil {
		var zero T
		return zero, err
	}
	v, err := pgx.CollectExactlyOneRow(rows, pgx.RowToStructByNameLax[T])
	return v, mapErr(err)
}

func mapErr(err error) error {
	if errors.Is(err, pgx.ErrNoRows) {
		return ErrNotFound
	}
	return err
}

func pgCode(err error) (code, constraint string) {
	var pe *pgconn.PgError
	if errors.As(err, &pe) {
		return pe.Code, pe.ConstraintName
	}
	return "", ""
}

func isUniqueViolation(err error) bool    { c, _ := pgCode(err); return c == "23505" }
func isExclusionViolation(err error) bool { c, _ := pgCode(err); return c == "23P01" }
func isFKViolation(err error) bool        { c, _ := pgCode(err); return c == "23503" }

// args builds positional query arguments.
type args struct{ vals []any }

func (a *args) add(v any) string {
	a.vals = append(a.vals, v)
	return fmt.Sprintf("$%d", len(a.vals))
}

// Patch is a partial UPDATE: only columns that were set are written.
type Patch struct {
	cols []string
	vals []any
}

// Set marks column = value for update.
func (p *Patch) Set(col string, v any) {
	p.cols = append(p.cols, col)
	p.vals = append(p.vals, v)
}

// Empty reports whether nothing was set.
func (p *Patch) Empty() bool { return len(p.cols) == 0 }

func (p *Patch) build(table, idCol string, id any, extraWhere string, extraArgs ...any) (string, []any) {
	a := &args{}
	sets := make([]string, 0, len(p.cols)+1)
	for i, c := range p.cols {
		sets = append(sets, c+" = "+a.add(p.vals[i]))
	}
	sets = append(sets, "updated_at = now()")
	where := idCol + " = " + a.add(id)
	if extraWhere != "" {
		for _, v := range extraArgs {
			extraWhere = strings.Replace(extraWhere, "?", a.add(v), 1)
		}
		where += " AND " + extraWhere
	}
	return fmt.Sprintf("UPDATE %s SET %s WHERE %s", table, strings.Join(sets, ", "), where), a.vals
}

// likeEscape escapes LIKE wildcards in user input.
func likeEscape(s string) string {
	return strings.NewReplacer(`\`, `\\`, `%`, `\%`, `_`, `\_`).Replace(s)
}

// distanceExpr returns SQL for km distance from (lat, lng) to the row's coordinates,
// plus a bounding-box predicate that uses the earthdistance GiST index.
func distanceExpr(a *args, lat, lng, radiusKm float64, alias string) (dist, within string) {
	la, ln := a.add(lat), a.add(lng)
	origin := fmt.Sprintf("ll_to_earth(%s, %s)", la, ln)
	point := fmt.Sprintf("ll_to_earth(%s.lat, %s.lng)", alias, alias)
	dist = fmt.Sprintf("(earth_distance(%s, %s) / 1000.0)", origin, point)
	r := a.add(radiusKm * 1000)
	within = fmt.Sprintf("earth_box(%s, %s) @> %s AND earth_distance(%s, %s) <= %s", origin, r, point, origin, point, r)
	return dist, within
}
