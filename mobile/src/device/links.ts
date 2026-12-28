import { Platform, Share } from 'react-native';

const WEB_URL = (process.env.EXPO_PUBLIC_WEB_URL ?? 'http://localhost:5173').replace(/\/+$/, '');

/** A page of the website. The app's pages have the same addresses. */
export const webUrl = (path: string) => WEB_URL + path;

/** The phone's own way to share a page: people without the app get the website. */
export function sharePage(title: string, path: string): void {
  const url = webUrl(path);
  // Android only passes the message on.
  const content = Platform.OS === 'ios' ? { url } : { message: `${title}\n${url}`, title };
  Share.share(content).catch(() => undefined);
}
