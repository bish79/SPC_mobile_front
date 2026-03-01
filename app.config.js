// Dynamic Expo Configuration
// This replaces hardcoded URLs with environment-aware configuration

const IS_DEV = process.env.APP_VARIANT === 'development';
const IS_STAGING = process.env.APP_VARIANT === 'staging';

const getEnvConfig = () => {
    if (IS_DEV) {
        return {
            apiUrl: 'http://192.168.31.24:5000',
            relayUrl: 'ws://192.168.31.24:3333',
            appName: 'SmartBox (Dev)',
        };
    } else if (IS_STAGING) {
        return {
            apiUrl: 'https://staging-api.smartbox.example.com',
            relayUrl: 'wss://staging-relay.smartbox.example.com',
            appName: 'SmartBox (Staging)',
        };
    } else {
        // Production
        return {
            apiUrl: 'https://api.smartbox.example.com',
            relayUrl: 'wss://relay.smartbox.example.com',
            appName: 'SmartBox',
        };
    }
};

const envConfig = getEnvConfig();

export default {
    expo: {
        name: envConfig.appName,
        slug: 'smart-parcel-box',
        version: '1.0.0',
        orientation: 'portrait',
        icon: './assets/icon.png',
        userInterfaceStyle: 'automatic',
        splash: {
            image: './assets/splash.png',
            resizeMode: 'contain',
            backgroundColor: '#111827',
        },
        ios: {
            supportsTablet: true,
            bundleIdentifier: 'com.smartbox.app',
        },
        android: {
            adaptiveIcon: {
                foregroundImage: './assets/adaptive-icon.png',
                backgroundColor: '#111827',
            },
            package: 'com.smartbox.app',
        },
        web: {
            favicon: './assets/favicon.png',
        },
        extra: {
            apiUrl: envConfig.apiUrl,
            relayUrl: envConfig.relayUrl,
            eas: {
                projectId: 'your-project-id', // Replace with actual EAS project ID
            },
        },
    },
};
