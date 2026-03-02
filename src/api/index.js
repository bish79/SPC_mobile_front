import axios from 'axios';
import { API_URL } from '../config';

// 1. Centralized Source of Truth for APIs
const api = axios.create({
    baseURL: API_URL,
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json',
    },
});

// 2. Automated Authentication (Request Interceptor)
// This automatically injects the 'Authorization: Bearer <token>' header into EVERY request.
// You no longer need to manually pass the token in every component or service function.
api.interceptors.request.use(
    (config) => {
        const { useAuthStore } = require('../store/useAuthStore');
        const token = useAuthStore.getState().token;
        if (token && token !== 'dummy-token') {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// 3. Global Error Recovery (Response Interceptor)
// This intercepts responses before your components see them.
// If the backend returns '401 Unauthorized' (e.g., token expired/invalid),
// it can immediately wipe the local token and trigger a redirect/logout,
// rather than handling this identically in 50 different API calls.
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            console.log('🔒 API returned 401 Unauthorized. Token expired.');
            const { useAuthStore } = require('../store/useAuthStore');
            useAuthStore.getState().logout(true);

            // In a real app, you might trigger a global event or Redux action
            // here to force the UI back to the Login screen.
        }
        return Promise.reject(error);
    }
);

export default api;
