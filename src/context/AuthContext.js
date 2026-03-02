import React, { createContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import { jwtDecode } from 'jwt-decode';
import Toast from 'react-native-toast-message';
import { authAPI } from '../api/auth';
import { handleError } from '../utils/errorHandler';

export const AuthContext = createContext();

// Helper: Check if token is expired
const isTokenExpired = (token) => {
    try {
        if (!token || token === 'dummy-token') return false; // Skip for dummy tokens
        const decoded = jwtDecode(token);
        const currentTime = Date.now() / 1000;
        return decoded.exp < currentTime;
    } catch (e) {
        console.log('Token decode error:', e);
        return true; // Treat invalid tokens as expired
    }
};

export const AuthProvider = ({ children }) => {
    const [isLoading, setIsLoading] = useState(false);
    const [userToken, setUserToken] = useState(null);
    const [userInfo, setUserInfo] = useState(null);

    const login = async (email, password) => {
        setIsLoading(true);
        console.log('🔗 Attempting login via API service');
        try {
            const response = await authAPI.login(email, password);
            const data = response.data;
            console.log('📦 Response data:', data);

            setUserInfo(data.user);
            setUserToken(data.token || 'dummy-token');
            await SecureStore.setItemAsync('userInfo', JSON.stringify(data.user));
            await SecureStore.setItemAsync('userToken', data.token || 'dummy-token');
            console.log('✅ Login successful, state updated');
        } catch (error) {
            console.log(`Login error:`, error);
            handleError(error, 'AuthContext:login');
            throw error;
        } finally {
            setIsLoading(false);
        }
    };

    const register = async (name, email, phone, serial, password) => {
        setIsLoading(true);
        try {
            const response = await authAPI.register(name, email, phone, serial, password);
            return response.data;
        } catch (error) {
            console.log(`Register error:`, error);
            handleError(error, 'AuthContext:register');
            throw error;
        } finally {
            setIsLoading(false);
        }
    };

    const logout = (showMessage = false) => {
        setIsLoading(true);
        setUserToken(null);
        setUserInfo(null);
        SecureStore.deleteItemAsync('userInfo');
        SecureStore.deleteItemAsync('userToken');
        setIsLoading(false);

        if (showMessage) {
            Toast.show({
                type: 'info',
                text1: 'Session Expired',
                text2: 'Please login again',
            });
        }
    };

    const isLoggedIn = async () => {
        try {
            setIsLoading(true);
            let storedUserInfo = await SecureStore.getItemAsync('userInfo');
            let storedToken = await SecureStore.getItemAsync('userToken');

            if (storedUserInfo && storedToken) {
                // Check if token is expired
                if (isTokenExpired(storedToken)) {
                    console.log('🔒 Token expired, auto-logout');
                    logout(true);
                    return;
                }

                setUserToken(storedToken);
                setUserInfo(JSON.parse(storedUserInfo));
            }
            setIsLoading(false);
        } catch (e) {
            console.log(`isLoggedIn error: ${e}`);
            setIsLoading(false);
        }
    };

    useEffect(() => {
        isLoggedIn();
    }, []);

    return (
        <AuthContext.Provider value={{ login, register, logout, isLoading, userToken, userInfo }}>
            {children}
        </AuthContext.Provider>
    );
};
