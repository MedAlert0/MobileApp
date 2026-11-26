import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEY = 'auth_token';
const USER_ID_KEY = 'user_id';

export async function saveToken(token: string) {
    if (Platform.OS === 'web') {
        localStorage.setItem(KEY, token);
    } else {
        await SecureStore.setItemAsync(KEY, token);
    }
}

export async function getToken() {
    if (Platform.OS === 'web') {
        return localStorage.getItem(KEY);
    } else {
        return await SecureStore.getItemAsync(KEY);
    }
}

export async function deleteToken() {
    if (Platform.OS === 'web') {
        localStorage.removeItem(KEY);
    } else {
        await SecureStore.deleteItemAsync(KEY);
    }
}

// The logged-in user's id, needed to register the push notification token.
export async function saveUserId(userId: number) {
    if (Platform.OS === 'web') {
        localStorage.setItem(USER_ID_KEY, String(userId));
    } else {
        await SecureStore.setItemAsync(USER_ID_KEY, String(userId));
    }
}

export async function getUserId(): Promise<number | null> {
    const value = Platform.OS === 'web'
        ? localStorage.getItem(USER_ID_KEY)
        : await SecureStore.getItemAsync(USER_ID_KEY);
    const id = Number(value);
    return value !== null && Number.isInteger(id) && id > 0 ? id : null;
}

export async function deleteUserId() {
    if (Platform.OS === 'web') {
        localStorage.removeItem(USER_ID_KEY);
    } else {
        await SecureStore.deleteItemAsync(USER_ID_KEY);
    }
}
