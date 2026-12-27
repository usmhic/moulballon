import * as Haptics from 'expo-haptics';

const quiet = (feedback: Promise<void>) => void feedback.catch(() => undefined);

/** Small taps the phone gives back, used the way the system apps use them. */
export const haptics = {
  /** Something was chosen: a filter, a quantity. */
  select: () => quiet(Haptics.selectionAsync()),
  success: () => quiet(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  error: () => quiet(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};
