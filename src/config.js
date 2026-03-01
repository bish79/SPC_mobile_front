import Constants from 'expo-constants';

// ⚠️ CHANGE THIS to your PC's local IP address for development
const DEV_IP = '192.168.31.24';

const ENV = {
    dev: {
        API_URL: `http://${DEV_IP}:5000`,
        RELAY_URL: `ws://${DEV_IP}:3333`,
        CONTROL_URL: `ws://${DEV_IP}:3335`,
        GRAPHQL_URL: `http://${DEV_IP}:4000`,
    },
    staging: {
        API_URL: 'https://staging-api.smartbox.com',
        RELAY_URL: 'wss://staging-relay.smartbox.com',
        CONTROL_URL: 'wss://staging-control.smartbox.com',
        GRAPHQL_URL: 'https://staging-graphql.smartbox.com',
    },
    prod: {
        API_URL: 'https://api.smartbox.com',
        RELAY_URL: 'wss://relay.smartbox.com',
        CONTROL_URL: 'wss://control.smartbox.com',
        GRAPHQL_URL: 'https://graphql.smartbox.com',
    }
};

const getEnvVars = () => {
    if (__DEV__) return ENV.dev;
    if (Constants.expoConfig?.extra?.environment === 'staging' || Constants.manifest?.extra?.environment === 'staging') return ENV.staging;
    return ENV.prod;
};

const envMap = getEnvVars();

export const API_URL = envMap.API_URL;
export const RELAY_URL = envMap.RELAY_URL;
export const CONTROL_URL = envMap.CONTROL_URL;
export const GRAPHQL_URL = envMap.GRAPHQL_URL;

// App Info
export const APP_VERSION = '1.0.0';
export const APP_NAME = 'SmartBox';

// Debug Mode
export const IS_DEV = __DEV__;

// Log on import to verify loading
console.log('📱 Config loaded - API_URL:', API_URL);

export default envMap;
