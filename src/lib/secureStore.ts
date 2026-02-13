import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export async function save(key: string, value: string) {
    try {
        if (Platform.OS === 'web') {
            localStorage.setItem(key, value);
        } else {
            await SecureStore.setItemAsync(key, value);
        }
    } catch (error) {
        console.error('SecureStore save error:', error);
        throw error;
    }
}

export async function getValueFor(key: string) {
    try {
        if (Platform.OS === 'web') {
            return localStorage.getItem(key);
        } else {
            return await SecureStore.getItemAsync(key);
        }
    } catch (error) {
        console.error('SecureStore get error:', error);
        throw error;
    }
}

export async function deleteItem(key: string) {
    try {
        if (Platform.OS === 'web') {
            localStorage.removeItem(key);
        } else {
            await SecureStore.deleteItemAsync(key);
        }
    } catch (error) {
        console.error('SecureStore delete error:', error);
        throw error;
    }
}
