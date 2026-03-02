import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import * as SecureStore from 'expo-secure-store';
import { authAPI } from '../api/auth';
import { handleError } from '../utils/errorHandler';
import { jwtDecode } from 'jwt-decode';

// Custom Storage Engine for Zustand to use Expo SecureStore
const secureStorage = {
    getItem: async (name) => {
        return (await SecureStore.getItemAsync(name)) || null;
    },
    setItem: async (name, value) => {
        await SecureStore.setItemAsync(name, value);
    },
    removeItem: async (name) => {
        await SecureStore.deleteItemAsync(name);
    },
};

export const useAuthStore = create(
    persist(
        (set, get) => ({
            user: null,
            token: null,
            isLoading: false,

            // Actions
            login: async (email, password) => {
                set({ isLoading: true });
                try {
                    const response = await authAPI.login(email, password);
                    const { user, token } = response.data;
                    set({ user, token: token || 'dummy-token' });
                } catch (error) {
                    handleError(error, 'useAuthStore:login');
                    throw error;
                } finally {
                    set({ isLoading: false });
                }
            },

            register: async (name, email, phone, serial, password) => {
                set({ isLoading: true });
                try {
                    const response = await authAPI.register(name, email, phone, serial, password);
                    return response.data;
                } catch (error) {
                    handleError(error, 'useAuthStore:register');
                    throw error;
                } finally {
                    set({ isLoading: false });
                }
            },

            logout: (showMessage = false) => {
                set({ user: null, token: null });
                if (showMessage) {
                    // Need to import Toast here if to be used
                }
            },

            // Utility to check token expiration
            isTokenExpired: () => {
                const token = get().token;
                if (!token || token === 'dummy-token') return false;
                try {
                    const decoded = jwtDecode(token);
                    const currentTime = Date.now() / 1000;
                    return decoded.exp < currentTime;
                } catch (e) {
                    return true;
                }
            },

            checkAuth: () => {
                if (get().isTokenExpired()) {
                    console.log('🔒 Token expired, auto-logout');
                    get().logout(true);
                }
            }
        }),
        {
            name: 'auth-storage', // unique name
            storage: createJSONStorage(() => secureStorage), // use SecureStore
        }
    )
);
