/** Names of the device itself, and the Android emulator's name for the computer it runs on. */
const THIS_MACHINE = ['localhost', '127.0.0.1', '10.0.2.2'];

/**
 * The address of the API. Passwords and tokens travel to it, so an app built for players only accepts
 * https. While developing, a phone may also reach a computer on the same network.
 */
export function apiAddress(address: string, developing: boolean): string {
  const [, scheme, host] = /^(https?):\/\/([^/:?#@]+)(?::\d+)?(?:\/|$)/i.exec(address) ?? [];
  if (!scheme || !host) throw new Error(`EXPO_PUBLIC_API_URL is not a web address: ${address}`);
  const safe = scheme.toLowerCase() === 'https' || THIS_MACHINE.includes(host.toLowerCase());
  if (!safe && !developing) throw new Error(`EXPO_PUBLIC_API_URL must start with https://`);
  return address.replace(/\/+$/, '');
}
