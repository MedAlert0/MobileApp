import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { getUserId } from '../api/token';
import { registerForPushNotifications, sendFcmToken } from './push';

// Mounted once in the root layout:
//  - refreshes the FCM token on the server when a logged-in user opens the app
//  - sends the new token when Firebase rotates it
//  - opens the app on Home when the user taps a notification
export function usePushNotifications() {
  useEffect(() => {
    // Push notifications are Android-only (FCM); the web build skips them.
    if (Platform.OS !== 'android') return;

    registerForPushNotifications();

    const tokenSub = Notifications.addPushTokenListener(async (token) => {
      const userId = await getUserId();
      if (userId !== null && typeof token.data === 'string') {
        await sendFcmToken(userId, token.data);
      }
    });

    const responseSub = Notifications.addNotificationResponseReceivedListener(() => {
      openHome();
    });

    // App was closed and opened by tapping a notification.
    const lastResponse = Notifications.getLastNotificationResponse();
    if (lastResponse) {
      Notifications.clearLastNotificationResponse();
      openHome();
    }

    return () => {
      tokenSub.remove();
      responseSub.remove();
    };
  }, []);
}

async function openHome() {
  if ((await getUserId()) !== null) router.navigate('/home');
}
