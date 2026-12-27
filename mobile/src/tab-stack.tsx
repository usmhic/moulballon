import { Stack } from 'expo-router';
import { useScreenOptions } from './screen-options';

/**
 * Each tab has its own native header. No large titles: iOS 26 can leave the place of one empty until
 * the page is scrolled.
 */
export function TabStack({ title }: { title: string }) {
  const screenOptions = useScreenOptions();
  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" options={{ title }} />
    </Stack>
  );
}
