import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { putJson } from '../api/client';
import { getUserId } from '../api/token';
import { ensureNotificationChannel } from './channels';

// Show notifications as a banner even when the app is open.
// (When the app is in the background Android shows them by itself.)
if (Platform.OS === 'android') Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Asks for permission (once) and returns this phone's FCM token,
// or null when notifications are not possible (denied, emulator without
// Google Play, Expo Go, missing google-services.json, ...).
// Never throws: login / signup must keep working without notifications.
export async function getFcmToken(): Promise<string | null> {
  if (Platform.OS !== 'android' || !Device.isDevice) return null;

  try {
    await ensureNotificationChannel();

    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') {
      ({ status } = await Notifications.requestPermissionsAsync());
    }
    if (status !== 'granted') return null;

    const token = await Notifications.getDevicePushTokenAsync();
    return typeof token.data === 'string' ? token.data : null;
  } catch (err) {
    console.warn('Could not get a push notification token:', err);
    return null;
  }
}

// Sends the token to the server for the logged-in user.
export async function sendFcmToken(userId: number, fcmToken: string | null) {
  try {
    const { status } = await putJson('/api/auth/fcm-token', { userId, fcm_token: fcmToken });
    if (status !== 200) console.warn('Saving the push token failed with status', status);
  } catch (err) {
    console.warn('Could not reach the server to save the push token:', err);
  }
}

// Re-registers the current token for the stored user (called on app start).
export async function registerForPushNotifications() {
  const userId = await getUserId();
  if (userId === null) return;
  const fcmToken = await getFcmToken();
  if (fcmToken) await sendFcmToken(userId, fcmToken);
}

// Stops push notifications for this phone (called on logout).
export async function unregisterPushNotifications() {
  const userId = await getUserId();
  if (userId !== null) await sendFcmToken(userId, null);
}
