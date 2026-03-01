import React, { useContext, useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import CustomButton from '../components/CustomButton';
import SlideButton from '../components/SlideButton';
import { AuthContext } from '../context/AuthContext';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import { CONTROL_URL, RELAY_URL } from '../config';

const DevicesScreen = () => {
    const { userInfo, userToken } = useContext(AuthContext);
    const [showCamera, setShowCamera] = useState(false);
    const [isConnected, setIsConnected] = useState(false);
    const socketRef = useRef(null);

    // 1. Setup Control WebSocket with Auto-Reconnect
    useEffect(() => {
        if (!userInfo?.device_serial || !userToken) return;

        let reconnectTimer = null;

        const connect = () => {
            console.log("🔗 Connecting Control Socket...");
            const wsUrl = `${CONTROL_URL}/viewer?target=${userInfo.device_serial}&token=${userToken}`;
            console.log("URL:", wsUrl);

            const ws = new WebSocket(wsUrl);
            socketRef.current = ws;

            ws.onopen = () => {
                console.log("✅ Control Socket Connected");
                setIsConnected(true);
            };

            ws.onclose = () => {
                console.log("❌ Control Socket Disconnected");
                setIsConnected(false);
                socketRef.current = null;
                // Auto-reconnect after 3 seconds
                reconnectTimer = setTimeout(connect, 3000);
            };

            ws.onerror = (e) => {
                console.log("⚠️ Socket Error:", e.message);
            };
        };

        connect();

        return () => {
            if (reconnectTimer) clearTimeout(reconnectTimer);
            if (socketRef.current) socketRef.current.close();
        };
    }, [userInfo, userToken]);

    // 2. Command Handlers (WebSocket)
    const handleUnlock = () => {
        const ws = socketRef.current;
        if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ action: 'UNLOCK' }));
            Toast.show({ type: 'success', text1: 'Unlock Command Sent' });
        } else {
            Toast.show({ type: 'error', text1: 'Not Connected', text2: 'Please wait for connection' });
        }
    };

    const handleLock = () => {
        const ws = socketRef.current;
        if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ action: 'LOCK' }));
            Toast.show({ type: 'success', text1: 'Lock Command Sent' });
        } else {
            Toast.show({ type: 'error', text1: 'Not Connected', text2: 'Please wait for connection' });
        }
    };

    // 3. WebView HTML for H.264 Streaming (UDP -> WebSocket -> JMuxer)
    const PLAYER_HTML = `
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <script type="text/javascript" src="https://cdn.jsdelivr.net/npm/jmuxer/dist/jmuxer.min.js"></script>
        <style>
          body { margin: 0; background: #000; display: flex; justify-content: center; align-items: center; height: 100vh; overflow: hidden; }
          #player { width: 100%; height: 100%; object-fit: contain; }
        </style>
      </head>
      <body>
        <video id="player" autoplay muted playsinline></video>
        <script>
           // Initialize JMuxer (H.264 Decoder)
           const jmuxer = new JMuxer({
              node: 'player',
              mode: 'video',
              flushingTime: 0,
              fps: 15,
              debug: false,
              video: { codec: 'avc1.42E01E' } // Baseline Profile 3.0
           });
           
           // Connect to WebSocket Broadcast
           const ws = new WebSocket("ws://192.168.31.24:3000");
           ws.binaryType = 'arraybuffer';
           
           ws.onmessage = (event) => {
              jmuxer.feed({ video: new Uint8Array(event.data) });
           };
           
           ws.onclose = () => console.log("Stream Disconnected");
        </script>
      </body>
    </html>
    `;

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 20 }} showsVerticalScrollIndicator={false}>
                <View style={styles.header}>
                    <Text style={styles.title}>My Devices</Text>
                    <Text style={styles.subHeader}>Serial: {userInfo?.device_serial}</Text>
                </View>

                {/* Camera Section */}
                <View style={[styles.card, { marginBottom: 20, height: 400, overflow: 'hidden' }]}>
                    <Text style={styles.cardTitle}>Live Camera Feed</Text>
                    {showCamera ? (
                        <WebView
                            originWhitelist={['*']}
                            source={{ html: PLAYER_HTML }}
                            style={{ flex: 1, backgroundColor: '#000' }}
                            javaScriptEnabled={true}
                            scrollEnabled={false}
                            allowsInlineMediaPlayback={true}
                            mediaPlaybackRequiresUserAction={false}
                            onError={() => Toast.show({ type: 'error', text1: 'Stream Error', text2: 'Check server' })}
                        />
                    ) : (
                        <View style={styles.cameraPlaceholder}>
                            <MaterialCommunityIcons name="cctv" size={50} color="#4b5563" />
                            <Text style={{ color: '#9ca3af', marginTop: 10 }}>Camera Offline</Text>
                        </View>
                    )}

                    <CustomButton
                        title={showCamera ? "Stop Stream" : "Start Stream"}
                        onPress={() => setShowCamera(!showCamera)}
                        style={{ marginTop: 10, backgroundColor: '#4f46e5', borderColor: '#4338ca' }}
                        icon={<MaterialCommunityIcons name={showCamera ? "camera-off" : "camera"} size={20} color="white" />}
                    />
                </View>

                {/* Controls */}
                <View style={[styles.card, { paddingBottom: 30 }]}>
                    <Text style={styles.cardTitle}>Controls</Text>
                    <View style={{ gap: 15 }}>
                        <SlideButton
                            label="Slide to Lock"
                            color="#ef4444"
                            containerStyle={{ backgroundColor: '#1f2937', borderColor: '#374151' }}
                            textStyle={{ color: '#6b7280' }}
                            onSlideSuccess={handleLock}
                        />

                        <SlideButton
                            label="Slide to Unlock"
                            color="#10b981"
                            containerStyle={{ backgroundColor: '#1f2937', borderColor: '#374151' }}
                            textStyle={{ color: '#6b7280' }}
                            onSlideSuccess={handleUnlock}
                        />
                    </View>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
        backgroundColor: '#111827', // Dark Background
    },
    header: {
        marginTop: 20,
        marginBottom: 20,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#f9fafb', // Light Text
    },
    subHeader: {
        fontSize: 16,
        color: '#9ca3af',
        marginTop: 5,
        fontFamily: 'monospace'
    },
    card: {
        backgroundColor: '#1f2937', // Dark Card
        borderRadius: 16,
        padding: 20,
        borderWidth: 1,
        borderColor: '#374151',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
        elevation: 5,
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 15,
        color: '#e5e7eb', // Light Title
    },
    cameraPlaceholder: {
        flex: 1,
        backgroundColor: '#111827', // Darker Placeholder
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: '#374151'
    }
});

export default DevicesScreen;
