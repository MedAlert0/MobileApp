import * as Notifications from 'expo-notifications';

// Must match ANDROID_CHANNEL_ID in the backend (src/services/notificationService.js)
// and "defaultChannel" of the expo-notifications plugin in app.json.
export const MEDICATION_CHANNEL_ID = 'medication-alerts';

// Android 8+ only shows notifications that belong to a channel, and Android 13+
// only shows the permission prompt once a channel exists.
export async function ensureNotificationChannel() {
  await Notifications.setNotificationChannelAsync(MEDICATION_CHANNEL_ID, {
    name: 'Medication alerts',
    description: 'Missed, taken and skipped doses',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    enableVibrate: true,
  });
}
