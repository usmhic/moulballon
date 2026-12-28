import * as Location from 'expo-location';
import { Alert, Linking, Platform } from 'react-native';
import type { AppMessages } from '@/domain/messages';

export interface Position {
  lat: number;
  lng: number;
}

/** Where the phone is, or null after telling the player why it is not known. */
export async function findPosition(app: AppMessages, cancel: string): Promise<Position | null> {
  const permission = await Location.requestForegroundPermissionsAsync().catch(() => null);
  if (permission && !permission.granted) {
    Alert.alert(app.locationDenied, undefined, [
      { text: cancel, style: 'cancel' },
      { text: app.openSettings, onPress: () => void Linking.openSettings() },
    ]);
    return null;
  }
  try {
    // A minute-old position is close enough for a list of games, and comes at once.
    const place =
      (await Location.getLastKnownPositionAsync({ maxAge: 60_000 })) ??
      (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
    return { lat: place.coords.latitude, lng: place.coords.longitude };
  } catch {
    Alert.alert(app.locationFailed);
    return null;
  }
}

/** Opens the way there in the phone's own maps app. */
export function openDirections({ lat, lng }: Position, name: string): void {
  const point = `${lat},${lng}`;
  const url =
    Platform.OS === 'ios'
      ? `https://maps.apple.com/?daddr=${point}&q=${encodeURIComponent(name)}`
      : `geo:${point}?q=${point}(${encodeURIComponent(name)})`;
  Linking.openURL(url).catch(() =>
    Linking.openURL(`https://www.openstreetmap.org/directions?to=${encodeURIComponent(point)}`),
  );
}
