import { useEffect, useRef, useState, useCallback } from 'react';
import { AppState } from 'react-native';

export const useWebSocket = (url, options = {}) => {
    const {
        onMessage,
        onOpen,
        onClose,
        onError,
        reconnectInterval = 3000,
        maxReconnectAttempts = 5,
    } = options;

    const [isConnected, setIsConnected] = useState(false);
    const [reconnectCount, setReconnectCount] = useState(0);
    const wsRef = useRef(null);
    const reconnectTimeoutRef = useRef(null);
    const appState = useRef(AppState.currentState);

    const connect = useCallback(() => {
        if (!url) return;

        console.log('🔗 Connecting to WebSocket:', url);

        const ws = new WebSocket(url);
        wsRef.current = ws;

        ws.onopen = () => {
            console.log('✅ WebSocket Connected');
            setIsConnected(true);
            setReconnectCount(0);
            onOpen?.();
        };

        ws.onmessage = (event) => {
            onMessage?.(event);
        };

        ws.onerror = (error) => {
            console.error('❌ WebSocket Error:', error);
            onError?.(error);
        };

        ws.onclose = () => {
            console.log('🔌 WebSocket Disconnected');
            setIsConnected(false);
            wsRef.current = null;
            onClose?.();

            // Attempt reconnection
            if (reconnectCount < maxReconnectAttempts) {
                reconnectTimeoutRef.current = setTimeout(() => {
                    console.log(`🔄 Reconnecting... (${reconnectCount + 1}/${maxReconnectAttempts})`);
                    setReconnectCount(prev => prev + 1);
                    connect();
                }, reconnectInterval);
            }
        };
    }, [url, reconnectCount, maxReconnectAttempts, reconnectInterval]);

    const disconnect = useCallback(() => {
        if (reconnectTimeoutRef.current) {
            clearTimeout(reconnectTimeoutRef.current);
        }
        if (wsRef.current) {
            wsRef.current.close();
            wsRef.current = null;
        }
    }, []);

    const send = useCallback((data) => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify(data));
            return true;
        }
        console.warn('⚠️ WebSocket not connected');
        return false;
    }, []);

    // Handle app state changes (background/foreground)
    useEffect(() => {
        const subscription = AppState.addEventListener('change', (nextAppState) => {
            if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
                // App came to foreground, reconnect if needed
                if (!isConnected) {
                    connect();
                }
            } else if (nextAppState.match(/inactive|background/)) {
                // App went to background, disconnect to save resources
                disconnect();
            }
            appState.current = nextAppState;
        });

        return () => subscription.remove();
    }, [isConnected, connect, disconnect]);

    useEffect(() => {
        connect();
        return () => disconnect();
    }, [url]);

    return { isConnected, send, disconnect, reconnect: connect };
};
