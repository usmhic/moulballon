import * as WebBrowser from 'expo-web-browser';
import { api, ask } from './api';

/** `later`: they closed the page. The booking itself says whether the money arrived. */
export type PaymentOutcome = 'success' | 'failed' | 'later';

/**
 * Opens the bank's page in the phone's browser, over the app, and waits until the player is back.
 * Card details never pass through the app.
 */
export async function pay(bookingId: string): Promise<PaymentOutcome> {
  const { url } = await ask(
    api.POST('/v1/bookings/{id}/checkout', {
      params: { path: { id: bookingId }, query: { app: true } },
    }),
  );
  const result = await WebBrowser.openAuthSessionAsync(url, 'moulballon://bookings');
  if (result.type !== 'success') return 'later';
  return result.url.includes('payment=success') ? 'success' : 'failed';
}
