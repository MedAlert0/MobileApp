import { router } from 'expo-router';
import { deleteToken } from '../api/token';

export async function logOut() {
    await deleteToken();
    router.replace('/');
}