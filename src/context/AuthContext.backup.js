import React, { createContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../config';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [isLoading, setIsLoading] = useState(false);
    const [userToken, setUserToken] = useState(null);
    const [userInfo, setUserInfo] = useState(null);

    const login = async (email, password) => {
        setIsLoading(true);
        console.log('🔗 Attempting login to:', `${API_URL}/api/login`);
        try {
            const response = await fetch(`${API_URL}/api/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email: email.trim(),
                    device_passcode: password.trim(),
                }),
            });

            const data = await response.json();
            console.log('📦 Response data:', data);

            if (response.ok) {
                setUserInfo(data.user);
                setUserToken(data.token || 'dummy-token');
                await AsyncStorage.setItem('userInfo', JSON.stringify(data.user));
                await AsyncStorage.setItem('userToken', data.token || 'dummy-token');
                console.log('✅ Login successful, state updated');
            } else {
                throw new Error(data.message || 'Login failed');
            }
        } catch (error) {
            console.log(`Login error: ${error}`);
            throw error;
        } finally {
            setIsLoading(false);
        }
    };

    const register = async (name, email, phone, serial, password) => {
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/api/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    name: name.trim(),
                    email: email.trim(),
                    phone: phone.trim(),
                    device_serial: serial.trim(),
                    device_passcode: password.trim(),
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Registration failed');
            }

            return data;
        } catch (error) {
            console.log(`Register error: ${error}`);
            throw error;
        } finally {
            setIsLoading(false);
        }
    };

    const logout = () => {
        setIsLoading(true);
        setUserToken(null);
        setUserInfo(null);
        AsyncStorage.removeItem('userInfo');
        AsyncStorage.removeItem('userToken');
        setIsLoading(false);
    };

    const isLoggedIn = async () => {
        try {
            setIsLoading(true);
            let storedUserInfo = await AsyncStorage.getItem('userInfo');
            let storedToken = await AsyncStorage.getItem('userToken');

            if (storedUserInfo && storedToken) {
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
