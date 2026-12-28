import * as ImagePicker from 'expo-image-picker';

/**
 * Lets the player choose a square photo and makes it small enough to send. The system's own picker
 * needs no permission. Undefined when they changed their mind.
 */
export async function choosePhoto(): Promise<FormData | undefined> {
  const picked = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.7,
  });
  const photo = picked.canceled ? undefined : picked.assets[0];
  if (!photo) return undefined;
  const body = new FormData();
  // React Native sends the file itself from an object like this one.
  body.append('file', {
    uri: photo.uri,
    name: photo.fileName ?? 'photo.jpg',
    type: photo.mimeType ?? 'image/jpeg',
  } as unknown as Blob);
  return body;
}
