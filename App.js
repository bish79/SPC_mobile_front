import React, { useContext } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuthStore } from './src/store/useAuthStore';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import WelcomeScreen from './src/screens/WelcomeScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import { ActivityIndicator, View } from 'react-native';
import Toast from 'react-native-toast-message';

import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import DevicesScreen from './src/screens/DevicesScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const AppTabs = () => {
    return (
        <Tab.Navigator
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: '#4f46e5',
                tabBarInactiveTintColor: 'gray',
            }}
        >
            <Tab.Screen
                name="DashboardTab"
                component={DashboardScreen}
                options={{
                    tabBarLabel: 'Home',
                    tabBarIcon: ({ color, size }) => (
                        <MaterialCommunityIcons name="home" color={color} size={size} />
                    ),
                }}
            />
            <Tab.Screen
                name="DevicesTab"
                component={DevicesScreen}
                options={{
                    tabBarLabel: 'Devices',
                    tabBarIcon: ({ color, size }) => (
                        <MaterialCommunityIcons name="cellphone-link" color={color} size={size} />
                    ),
                }}
            />
        </Tab.Navigator>
    );
};

const AppNav = () => {
    const isLoading = useAuthStore(state => state.isLoading);
    const token = useAuthStore(state => state.token);
    const checkAuth = useAuthStore(state => state.checkAuth);
    const [hasHydrated, setHasHydrated] = React.useState(false);

    React.useEffect(() => {
        useAuthStore.persist.onFinishHydration(() => setHasHydrated(true));

        // If already hydrated (sync engines)
        if (useAuthStore.persist.hasHydrated()) setHasHydrated(true);

        checkAuth();
    }, []);

    // AI Alert Polling
    // AI Alert Polling (DISABLED PER USER REQUEST)
    /*
    React.useEffect(() => {
        if (!userToken) return;

        const checkAlerts = async () => {
            try {
                // Import API_URL dynamically or use hardcoded for now if import fails
                // Better to import it at top, but for minimal diff:
                const { API_URL } = require('./src/config');
                const response = await fetch(`${API_URL}/api/monitor/latest`);
                const data = await response.json();

                if (data.id > lastAlertId && data.id !== 0) {
                    setLastAlertId(data.id);
                    // Show Notification
                    Toast.show({
                        type: 'info',
                        text1: '📷 AI Guard Alert',
                        text2: `${data.label} Detected!`,
                        visibilityTime: 4000,
                    });
                }
            } catch (e) {
                // Silent fail for polling
            }
        };

        const interval = setInterval(checkAlerts, 5000); // Poll every 5s
        return () => clearInterval(interval);
    }, [userToken, lastAlertId]);
    */

    if (isLoading || !hasHydrated) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#111827' }}>
                <ActivityIndicator size="large" color="#4f46e5" />
            </View>
        );
    }

    return (
        <NavigationContainer>
            <Stack.Navigator screenOptions={{ headerShown: false }}>
                {token !== null ? (
                    <Stack.Screen name="Home" component={AppTabs} />
                ) : (
                    <>
                        <Stack.Screen name="Welcome" component={WelcomeScreen} />
                        <Stack.Screen name="Login" component={LoginScreen} />
                        <Stack.Screen name="Register" component={RegisterScreen} />
                    </>
                )}
            </Stack.Navigator>
            <Toast />
        </NavigationContainer>
    );
};

import ErrorBoundary from './src/components/ErrorBoundary';

export default function App() {
    return (
        <ErrorBoundary>
            <AppNav />
        </ErrorBoundary>
    );
}
