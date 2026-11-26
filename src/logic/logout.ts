import { router } from 'expo-router';
import { deleteToken, deleteUserId } from '../api/token';
import { unregisterPushNotifications } from '../notifications/push';

export async function logOut() {
    // Tell the server first, while the user id is still known.
    await unregisterPushNotifications();
    await deleteToken();
    await deleteUserId();
    router.replace('/');
}