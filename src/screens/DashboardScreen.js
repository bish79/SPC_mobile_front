import React, { useContext, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import CustomButton from '../components/CustomButton';
import { useAuthStore } from '../store/useAuthStore';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { API_URL } from '../config';

// Hardcoded for now if not in config, matches your setup
// const RELAY_URL = "ws://192.168.31.24:3333";

const DashboardScreen = () => {
    const userInfo = useAuthStore(state => state.user);
    const logout = useAuthStore(state => state.logout);

    // REST/Context Data Fetching
    const displayName = userInfo?.name || 'User';

    // 1. Setup Control WebSocket
    // Removed unused socket logic
    useEffect(() => {
        // No-op or fetch stats if needed
    }, []);

    // 2. Command Handlers (Removed)

    // 3. WebView HTML (Removed)

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 20 }} showsVerticalScrollIndicator={false}>
                <View style={styles.header}>
                    <Text style={styles.welcome}>Hello, {displayName.split(' ')[0]} 👋</Text>
                    <View style={styles.statusBadge}>
                        <View style={styles.dot} />
                        <Text style={styles.statusText}>Connected</Text>
                    </View>
                </View>

                {/* Dashboard Stats / Info Cards */}
                <View style={styles.gridContainer}>
                    <View style={styles.statCard}>
                        <MaterialCommunityIcons name="clock-outline" size={24} color="#6366f1" />
                        <Text style={styles.statValue}>Active</Text>
                        <Text style={styles.statLabel}>Status</Text>
                    </View>
                    <View style={styles.statCard}>
                        <MaterialCommunityIcons name="shield-check" size={24} color="#10b981" />
                        <Text style={styles.statValue}>Secure</Text>
                        <Text style={styles.statLabel}>System</Text>
                    </View>
                </View>

                <View style={styles.infoCard}>
                    <Text style={styles.infoTitle}>Welcome Back</Text>
                    <Text style={styles.infoText}>
                        Your system is online and functioning normally. Go to the "Devices" tab to view live feeds and manage your locks.
                    </Text>
                </View>

                <View style={{ flex: 1, minHeight: 20 }} />

                <CustomButton
                    title="Sign Out"
                    onPress={logout}
                    style={{ backgroundColor: '#fff', borderWidth: 1, borderColor: '#ef4444', marginBottom: 20 }}
                />
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
        backgroundColor: '#f3f4f6',
    },
    header: {
        marginTop: 10,
        marginBottom: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    welcome: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#111827',
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#d1fae5',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 20,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#10b981',
        marginRight: 6
    },
    statusText: {
        color: '#065f46',
        fontWeight: '600',
        fontSize: 12
    },
    gridContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 20
    },
    statCard: {
        backgroundColor: 'white',
        width: '48%',
        padding: 15,
        borderRadius: 16,
        alignItems: 'center',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
        elevation: 2,
    },
    statValue: {
        fontSize: 16,
        fontWeight: 'bold',
        marginTop: 5,
        color: '#1f2937'
    },
    statLabel: {
        fontSize: 12,
        color: '#6b7280',
        marginTop: 2
    },
    infoCard: {
        backgroundColor: '#e0e7ff',
        padding: 20,
        borderRadius: 16,
        marginBottom: 20
    },
    infoTitle: {
        color: '#4338ca',
        fontWeight: 'bold',
        fontSize: 16,
        marginBottom: 8
    },
    infoText: {
        color: '#3730a3',
        lineHeight: 20
    },
    // videoContainer styles removed
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 15,
        color: '#374151'
    }
});

export default DashboardScreen;
