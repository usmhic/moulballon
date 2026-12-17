// Package mail sends transactional e-mails over plain SMTP (any provider, or a
// self-hosted server). Without SMTP_HOST, e-mails are written to the log.
package mail

import (
	"context"
	"crypto/tls"
	"fmt"
	"log/slog"
	"mime"
	"net"
	"net/mail"
	"net/smtp"
	"strconv"
	"strings"
	"time"

	"github.com/usmhic/moulballon/api/internal/config"
)

// Message is an e-mail to send.
type Message struct {
	To      string
	Subject string
	Text    string
}

// Sender delivers e-mails.
type Sender interface {
	Send(ctx context.Context, m Message) error
}

// New returns an SMTP sender, or a log sender when SMTP is not configured.
func New(cfg config.SMTPConfig, log *slog.Logger) Sender {
	if cfg.Host == "" {
		return &LogSender{Log: log}
	}
	return &SMTPSender{cfg: cfg}
}

// LogSender logs e-mails instead of sending them (development).
type LogSender struct{ Log *slog.Logger }

// Send logs the message.
func (l *LogSender) Send(ctx context.Context, m Message) error {
	l.Log.InfoContext(ctx, "email (not sent: SMTP_HOST unset)", "to", m.To, "subject", m.Subject, "body", m.Text)
	return nil
}

// SMTPSender sends e-mails through an SMTP server (STARTTLS or implicit TLS on 465).
type SMTPSender struct{ cfg config.SMTPConfig }

// Send delivers the message.
func (s *SMTPSender) Send(ctx context.Context, m Message) error {
	from, err := mail.ParseAddress(s.cfg.From)
	if err != nil {
		return fmt.Errorf("mail: invalid SMTP_FROM: %w", err)
	}
	if strings.ContainsAny(m.To, "\r\n") || strings.ContainsAny(m.Subject, "\r\n") {
		return fmt.Errorf("mail: header injection attempt")
	}
	addr := net.JoinHostPort(s.cfg.Host, strconv.Itoa(s.cfg.Port))
	d := net.Dialer{Timeout: 10 * time.Second}
	var conn net.Conn
	if s.cfg.Port == 465 {
		conn, err = tls.DialWithDialer(&d, "tcp", addr, &tls.Config{ServerName: s.cfg.Host, MinVersion: tls.VersionTLS12})
	} else {
		conn, err = d.DialContext(ctx, "tcp", addr)
	}
	if err != nil {
		return err
	}
	c, err := smtp.NewClient(conn, s.cfg.Host)
	if err != nil {
		return err
	}
	defer c.Close()
	if ok, _ := c.Extension("STARTTLS"); ok && s.cfg.Port != 465 {
		if err := c.StartTLS(&tls.Config{ServerName: s.cfg.Host, MinVersion: tls.VersionTLS12}); err != nil {
			return err
		}
	}
	if s.cfg.Username != "" {
		if err := c.Auth(smtp.PlainAuth("", s.cfg.Username, s.cfg.Password, s.cfg.Host)); err != nil {
			return err
		}
	}
	if err := c.Mail(from.Address); err != nil {
		return err
	}
	if err := c.Rcpt(m.To); err != nil {
		return err
	}
	w, err := c.Data()
	if err != nil {
		return err
	}
	if _, err := w.Write(Build(s.cfg.From, m)); err != nil {
		return err
	}
	if err := w.Close(); err != nil {
		return err
	}
	return c.Quit()
}

// Build renders an RFC 5322 message with UTF-8 headers and body.
func Build(from string, m Message) []byte {
	var b strings.Builder
	fmt.Fprintf(&b, "From: %s\r\n", from)
	fmt.Fprintf(&b, "To: %s\r\n", m.To)
	fmt.Fprintf(&b, "Subject: %s\r\n", mime.QEncoding.Encode("utf-8", m.Subject))
	fmt.Fprintf(&b, "Date: %s\r\n", time.Now().Format(time.RFC1123Z))
	b.WriteString("MIME-Version: 1.0\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Transfer-Encoding: 8bit\r\n\r\n")
	b.WriteString(strings.ReplaceAll(m.Text, "\n", "\r\n"))
	return []byte(b.String())
}
