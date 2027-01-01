#!/usr/bin/env node
// A walk through the Moul Ballon API with nothing but fetch (Node.js 22+).
//
//   node examples/api-client/client.mjs
//
// It browses public data, signs up a new (fictional) player, registers a
// device for push notifications, books a pitch and cancels the booking, then
// has a demo player send the new player a connection request, which produces a
// push notification. Run it against a stack started with demo data
// (`docker compose up`); with the push-gateway example running too, the
// notification shows up in the gateway's log.

const API_URL = (process.env.API_URL ?? 'http://localhost:8080').replace(/\/$/, '');
// Demo accounts exist only when the API runs with demo data (never in production).
const DEMO_EMAIL = process.env.DEMO_EMAIL ?? 'yassine@moulballon.test';
const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? 'demo-password';
const CITY = process.env.CITY ?? 'casablanca';

const sleep = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));

/**
 * Calls the API and returns the parsed JSON body (or null for 204). Signing up and in is limited
 * per address: when the API answers 429, it waits as long as `Retry-After` says and tries once more.
 */
async function api(method, path, { token, body, query, retry = true } = {}) {
  const url = new URL(API_URL + path);
  for (const [k, v] of Object.entries(query ?? {})) url.searchParams.set(k, String(v));
  const res = await fetch(url, {
    method,
    headers: {
      Accept: 'application/json',
      'Accept-Language': 'en',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 429 && retry) {
    const seconds = Number(res.headers.get('Retry-After')) || 60;
    console.log(`Too many requests: waiting ${seconds} s, as the API asks.`);
    await sleep(seconds);
    return api(method, path, { token, body, query, retry: false });
  }
  const data = res.status === 204 ? null : await res.json();
  if (!res.ok) {
    // Errors look like {"error": {"code": "...", "message": "..."}}.
    const err = new Error(`${method} ${path}: ${res.status} ${data?.error?.message ?? ''}`.trim());
    err.code = data?.error?.code;
    throw err;
  }
  return data;
}

const step = (text) => console.log(`\n== ${text}`);
const mad = (cents) => `${(cents / 100).toFixed(2)} MAD`;
// Calendar date (YYYY-MM-DD) in Morocco, where all venues are.
const moroccoDate = (d) => d.toLocaleDateString('en-CA', { timeZone: 'Africa/Casablanca' });

step('Public data');
const meta = await api('GET', '/v1/meta');
console.log(`Game formats: ${meta.formats.join(', ')}; prices in ${meta.currency}`);
const cities = await api('GET', '/v1/cities');
console.log(
  `Active cities: ${cities
    .filter((c) => c.active)
    .map((c) => c.name)
    .join(', ')}`,
);

const games = await api('GET', '/v1/games', { query: { cityId: CITY, limit: 5 } });
console.log(`Next games in ${CITY}:`);
for (const g of games.items) {
  console.log(`  ${g.startsAt}  ${g.title}  (${g.playersCount}/${g.maxPlayers} players)`);
}

const venues = await api('GET', '/v1/venues', { query: { cityId: CITY, limit: 5 } });
const venue = await api('GET', `/v1/venues/${venues.items[0].id}`);
console.log(`Venue: ${venue.name}, ${venue.pitches.length} pitch(es)`);

step('Sign up a new player');
const email = `example+${Date.now()}@example.com`;
const me = await api('POST', '/v1/auth/register', {
  body: {
    email,
    password: `example-${crypto.randomUUID()}`,
    displayName: 'Example Player',
    cityId: CITY,
    locale: 'en',
  },
});
const token = me.accessToken;
console.log(`Signed up ${me.user.displayName} <${email}>`);

// The token is whatever your push provider gave the device (FCM, APNs, Web Push...).
const deviceToken = `example-device-${crypto.randomUUID()}`;
await api('POST', '/v1/me/devices', { token, body: { platform: 'web', token: deviceToken } });
console.log(`Registered device ${deviceToken}`);

step('Book a pitch for tomorrow, then cancel');
const pitch = venue.pitches[0];
const tomorrow = moroccoDate(new Date(Date.now() + 24 * 3600 * 1000));
const day = await api('GET', `/v1/pitches/${pitch.id}/availability`, {
  query: { date: tomorrow },
});
const slot = day.slots.find((s) => s.available);
if (!slot) {
  console.log(`No free slot on ${pitch.name} on ${tomorrow}; skipping the booking.`);
} else {
  const booking = await api('POST', '/v1/bookings', {
    token,
    body: { pitchId: pitch.id, startsAt: slot.startsAt, paymentMethod: 'cash' },
  });
  console.log(
    `Booked ${booking.pitchName} at ${booking.venueName}, ${booking.startsAt}: ` +
      `${booking.status}, ${mad(booking.priceCents)}`,
  );
  await api('POST', `/v1/bookings/${booking.id}/cancel`, {
    token,
    body: { reason: 'Example run' },
  });
  console.log('Cancelled it again.');
}

step('Trigger a push notification');
const demo = await api('POST', '/v1/auth/login', {
  body: { email: DEMO_EMAIL, password: DEMO_PASSWORD },
});
await api('POST', '/v1/connections', {
  token: demo.accessToken,
  body: { userId: me.user.id },
});
console.log(`${demo.user.displayName} asked ${me.user.displayName} to connect.`);

const unread = await api('GET', '/v1/notifications/unread-count', { token });
console.log(`${me.user.displayName} has ${unread.count} unread notification(s).`);
console.log(`The API pushes it to device ${deviceToken} within a few seconds.`);
console.log('With the push-gateway example running, see: docker compose logs push-gateway');
