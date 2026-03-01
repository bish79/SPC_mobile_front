// Centralized Configuration
// Simplified for reliable development

// ⚠️ CHANGE THIS to your PC's local IP address
const DEV_IP = '192.168.31.24';

// API Configuration
export const API_URL = `http://${DEV_IP}:5000`;
export const RELAY_URL = `ws://${DEV_IP}:3333`;      // Old WebSocket relay
export const CONTROL_URL = `ws://${DEV_IP}:3335`;   // New MJPEG control server
export const GRAPHQL_URL = `http://${DEV_IP}:4000`; // New GraphQL Backend

// App Info
export const APP_VERSION = '1.0.0';
export const APP_NAME = 'SmartBox';

// Debug Mode
export const IS_DEV = __DEV__;

// Log on import to verify loading
console.log('📱 Config loaded - API_URL:', API_URL);
