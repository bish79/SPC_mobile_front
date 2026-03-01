# Smart Parcel Box Mobile App - Code Review & Improvement Suggestions

## Executive Summary

Your React Native application has a solid foundation with good UI/UX elements. However, there are critical security vulnerabilities, architectural issues, and opportunities for significant improvements across performance, maintainability, and user experience.

---

## 🔴 CRITICAL ISSUES (Fix Immediately)

### 1. **Hardcoded API URLs & Sensitive Data**
**Problem:** IP addresses and URLs are hardcoded throughout the codebase
```javascript
// config.js - INSECURE
const DEV_IP = '192.168.31.24';
export const API_URL = `http://${DEV_IP}:5000`;
```

**Solution:**
- Use environment variables with `expo-constants`
- Never commit `.env` files
- Use different configs for dev/staging/production

```javascript
// config.js - SECURE VERSION
import Constants from 'expo-constants';

const ENV = {
  dev: {
    apiUrl: 'http://192.168.31.24:5000',
    controlUrl: 'ws://192.168.31.24:3335',
  },
  staging: {
    apiUrl: 'https://staging-api.yourapp.com',
    controlUrl: 'wss://staging-control.yourapp.com',
  },
  prod: {
    apiUrl: 'https://api.yourapp.com',
    controlUrl: 'wss://control.yourapp.com',
  }
};

const getEnvVars = () => {
  if (__DEV__) return ENV.dev;
  if (Constants.manifest?.extra?.environment === 'staging') return ENV.staging;
  return ENV.prod;
};

export default getEnvVars();
```

### 2. **JWT Token Storage - Security Vulnerability**
**Problem:** Tokens stored in AsyncStorage (not secure on Android)

**Current:**
```javascript
await AsyncStorage.setItem('userToken', data.token);
```

**Solution:** Use `expo-secure-store` for tokens
```javascript
import * as SecureStore from 'expo-secure-store';

// Store token securely
await SecureStore.setItemAsync('userToken', data.token);

// Retrieve token
const token = await SecureStore.getItemAsync('userToken');
```

### 3. **WebSocket Connections - No Error Recovery**
**Problem:** DevicesScreen.js creates WebSocket without proper cleanup or error handling

**Issues:**
- Memory leaks on component unmount
- No connection health monitoring
- Hardcoded URLs in WebView HTML

**Solution:** Implement robust WebSocket management (see detailed section below)

### 4. **Password Validation - Too Weak**
**Problem:** Only 6 character minimum, no complexity requirements

**Current:**
```javascript
if (password.length < 6) {
    newErrors.password = "Password must be at least 6 characters";
}
```

**Solution:**
```javascript
const validatePassword = (password) => {
    if (password.length < 8) {
        return "Password must be at least 8 characters";
    }
    if (!/[A-Z]/.test(password)) {
        return "Password must contain an uppercase letter";
    }
    if (!/[a-z]/.test(password)) {
        return "Password must contain a lowercase letter";
    }
    if (!/[0-9]/.test(password)) {
        return "Password must contain a number";
    }
    if (!/[!@#$%^&*]/.test(password)) {
        return "Password must contain a special character";
    }
    return null;
};
```

---

## 🟡 HIGH PRIORITY IMPROVEMENTS

### 5. **State Management - No Global State Solution**
**Problem:** Context API used for authentication only; prop drilling likely elsewhere

**Recommendation:** Implement a proper state management solution

**Option A: Zustand (Lightweight)**
```javascript
// stores/useAuthStore.js
import create from 'zustand';
import { persist } from 'zustand/middleware';
import * as SecureStore from 'expo-secure-store';

const secureStorage = {
  getItem: async (name) => await SecureStore.getItemAsync(name),
  setItem: async (name, value) => await SecureStore.setItemAsync(name, value),
  removeItem: async (name) => await SecureStore.deleteItemAsync(name),
};

export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      login: (user, token) => set({ user, token, isAuthenticated: true }),
      logout: () => set({ user: null, token: null, isAuthenticated: false }),
    }),
    {
      name: 'auth-storage',
      getStorage: () => secureStorage,
    }
  )
);
```

**Option B: React Query (For Server State)**
```javascript
// For API data fetching and caching
import { useQuery, useMutation, QueryClient } from '@tanstack/react-query';

const useDeviceStatus = (deviceSerial) => {
  return useQuery({
    queryKey: ['device', deviceSerial],
    queryFn: () => fetchDeviceStatus(deviceSerial),
    refetchInterval: 5000, // Poll every 5 seconds
  });
};
```

### 6. **API Layer - No Abstraction**
**Problem:** Fetch calls scattered throughout components

**Solution:** Create a centralized API service
```javascript
// services/api.js
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import ENV from '../config';

const api = axios.create({
  baseURL: ENV.apiUrl,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - Add auth token
api.interceptors.request.use(
  async (config) => {
    const token = await SecureStore.getItemAsync('userToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - Handle errors globally
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Token expired, logout user
      await SecureStore.deleteItemAsync('userToken');
      // Navigate to login (use navigation ref)
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (email, password) => 
    api.post('/api/login', { email, device_passcode: password }),
  
  register: (data) => 
    api.post('/api/register', data),
  
  refreshToken: () => 
    api.post('/api/refresh'),
};

export const deviceAPI = {
  getStatus: (serial) => 
    api.get(`/api/devices/${serial}`),
  
  sendCommand: (serial, command) => 
    api.post(`/api/devices/${serial}/command`, { action: command }),
};

export default api;
```

### 7. **WebSocket Management - Needs Complete Overhaul**
**Problem:** WebSocket in DevicesScreen is fragile and unmaintained

**Solution:** Create a custom hook with reconnection logic
```javascript
// hooks/useWebSocket.js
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
```

**Usage in DevicesScreen:**
```javascript
const { isConnected, send } = useWebSocket(
  `${CONTROL_URL}/viewer?target=${userInfo.device_serial}&token=${userToken}`,
  {
    onMessage: (event) => {
      console.log('Received:', event.data);
    },
    onOpen: () => {
      Toast.show({ type: 'success', text1: 'Connected to device' });
    },
    onClose: () => {
      Toast.show({ type: 'info', text1: 'Disconnected' });
    },
  }
);

const handleUnlock = () => {
  if (send({ action: 'UNLOCK' })) {
    Toast.show({ type: 'success', text1: 'Unlock Command Sent' });
  } else {
    Toast.show({ type: 'error', text1: 'Not Connected' });
  }
};
```

### 8. **Error Handling - Inconsistent**
**Problem:** Some errors caught, others ignored; no global error tracking

**Solution:** Implement comprehensive error handling
```javascript
// utils/errorHandler.js
import Toast from 'react-native-toast-message';
import * as Sentry from 'sentry-expo'; // Add Sentry for production

export class AppError extends Error {
  constructor(message, code, statusCode) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
    this.name = 'AppError';
  }
}

export const handleError = (error, context = '') => {
  console.error(`Error in ${context}:`, error);

  // Log to crash reporting service in production
  if (!__DEV__) {
    Sentry.Native.captureException(error, {
      tags: { context },
    });
  }

  // User-friendly error messages
  let userMessage = 'Something went wrong';
  
  if (error instanceof AppError) {
    userMessage = error.message;
  } else if (error.response) {
    // API error
    userMessage = error.response.data?.message || 'Server error occurred';
  } else if (error.request) {
    // Network error
    userMessage = 'Network error. Please check your connection';
  }

  Toast.show({
    type: 'error',
    text1: 'Error',
    text2: userMessage,
    visibilityTime: 4000,
  });
};
```

### 9. **Form Validation - Duplicated Logic**
**Problem:** Validation logic repeated in LoginScreen and RegisterScreen

**Solution:** Create reusable validation utilities
```javascript
// utils/validation.js
export const validators = {
  email: (value) => {
    if (!value?.trim()) return 'Email is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Invalid email format';
    return null;
  },

  phone: (value) => {
    if (!value?.trim()) return 'Phone is required';
    const cleaned = value.replace(/\D/g, '');
    if (cleaned.length !== 10) return 'Enter a valid 10-digit phone';
    return null;
  },

  password: (value) => {
    if (!value) return 'Password is required';
    if (value.length < 8) return 'Password must be at least 8 characters';
    if (!/[A-Z]/.test(value)) return 'Must contain an uppercase letter';
    if (!/[a-z]/.test(value)) return 'Must contain a lowercase letter';
    if (!/[0-9]/.test(value)) return 'Must contain a number';
    return null;
  },

  deviceSerial: (value) => {
    if (!value?.trim()) return 'Device serial is required';
    if (!/^SN-?[A-Z0-9]{3,12}$/i.test(value)) {
      return 'Format: SN followed by ID (e.g., SN025)';
    }
    return null;
  },

  required: (value, fieldName = 'This field') => {
    if (!value?.trim()) return `${fieldName} is required`;
    return null;
  },
};

export const validateForm = (fields, rules) => {
  const errors = {};
  
  Object.keys(rules).forEach(field => {
    const rule = rules[field];
    const value = fields[field];
    
    if (Array.isArray(rule)) {
      // Multiple validators
      for (const validator of rule) {
        const error = validator(value);
        if (error) {
          errors[field] = error;
          break;
        }
      }
    } else {
      // Single validator
      const error = rule(value);
      if (error) errors[field] = error;
    }
  });

  return {
    errors,
    isValid: Object.keys(errors).length === 0,
  };
};
```

**Usage:**
```javascript
// In LoginScreen.js
import { validators, validateForm } from '../utils/validation';

const handleLogin = async () => {
  const { errors, isValid } = validateForm(
    { email, password },
    {
      email: validators.email,
      password: validators.required,
    }
  );

  if (!isValid) {
    setErrors(errors);
    return;
  }
  
  // Proceed with login...
};
```

---

## 🟢 RECOMMENDED IMPROVEMENTS

### 10. **TypeScript Migration**
**Benefit:** Catch errors at compile-time, better IDE support, improved maintainability

**Migration Path:**
1. Rename files from `.js` to `.tsx`
2. Add type definitions incrementally
3. Enable strict mode gradually

```typescript
// Example: AuthContext.tsx
import React, { createContext, useState, useEffect, ReactNode } from 'react';

interface User {
  id: string;
  name: string;
  email: string;
  device_serial: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  // Implementation...
};
```

### 11. **Performance Optimizations**

**A. Memoization**
```javascript
// Use React.memo for expensive components
import React, { memo } from 'react';

const DeviceCard = memo(({ device, onPress }) => {
  return (
    // Component JSX
  );
}, (prevProps, nextProps) => {
  // Custom comparison
  return prevProps.device.id === nextProps.device.id &&
         prevProps.device.status === nextProps.device.status;
});
```

**B. Use useMemo and useCallback**
```javascript
const DevicesScreen = () => {
  const { userInfo } = useContext(AuthContext);

  // Memoize computed values
  const wsUrl = useMemo(
    () => `${CONTROL_URL}/viewer?target=${userInfo?.device_serial}`,
    [userInfo?.device_serial]
  );

  // Memoize callbacks
  const handleUnlock = useCallback(() => {
    send({ action: 'UNLOCK' });
  }, [send]);

  return (/* ... */);
};
```

**C. Image Optimization**
```javascript
// Use FastImage for better performance
import FastImage from 'react-native-fast-image';

<FastImage
  source={{ uri: imageUrl, priority: FastImage.priority.high }}
  resizeMode={FastImage.resizeMode.cover}
  style={styles.image}
/>
```

### 12. **Testing Infrastructure**

**Add Jest and React Native Testing Library**
```json
// package.json
{
  "devDependencies": {
    "@testing-library/react-native": "^12.0.0",
    "@testing-library/jest-native": "^5.4.0",
    "jest": "^29.0.0"
  },
  "scripts": {
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage"
  }
}
```

**Example Test:**
```javascript
// __tests__/components/CustomButton.test.js
import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import CustomButton from '../../src/components/CustomButton';

describe('CustomButton', () => {
  it('renders correctly', () => {
    const { getByText } = render(<CustomButton title="Test Button" />);
    expect(getByText('Test Button')).toBeTruthy();
  });

  it('calls onPress when clicked', () => {
    const onPress = jest.fn();
    const { getByText } = render(
      <CustomButton title="Test Button" onPress={onPress} />
    );
    
    fireEvent.press(getByText('Test Button'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('shows loading indicator when isLoading is true', () => {
    const { getByTestId } = render(
      <CustomButton title="Test Button" isLoading={true} />
    );
    
    expect(getByTestId('loading-indicator')).toBeTruthy();
  });
});
```

### 13. **Code Organization - Restructure**

**Current Structure Issues:**
- Components mixed with screens
- No separation of concerns
- Configuration scattered

**Proposed Structure:**
```
src/
├── api/
│   ├── index.js          # Axios instance
│   ├── auth.js           # Auth endpoints
│   └── devices.js        # Device endpoints
├── components/
│   ├── common/           # Reusable components
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   └── Card.tsx
│   ├── device/           # Device-specific components
│   │   ├── DeviceCard.tsx
│   │   └── CameraFeed.tsx
│   └── index.ts          # Barrel export
├── config/
│   ├── env.js            # Environment config
│   └── constants.js      # App constants
├── context/              # React Context
│   └── AuthContext.tsx
├── hooks/                # Custom hooks
│   ├── useWebSocket.ts
│   ├── useAuth.ts
│   └── useDevices.ts
├── navigation/
│   ├── AppNavigator.tsx
│   ├── AuthNavigator.tsx
│   └── TabNavigator.tsx
├── screens/
│   ├── auth/
│   │   ├── LoginScreen.tsx
│   │   ├── RegisterScreen.tsx
│   │   └── WelcomeScreen.tsx
│   └── main/
│       ├── DashboardScreen.tsx
│       └── DevicesScreen.tsx
├── services/             # Business logic
│   ├── authService.ts
│   └── deviceService.ts
├── store/                # State management
│   ├── slices/
│   └── index.ts
├── theme/                # Styling
│   ├── colors.ts
│   ├── typography.ts
│   └── spacing.ts
├── types/                # TypeScript types
│   ├── api.ts
│   ├── device.ts
│   └── user.ts
└── utils/
    ├── validation.ts
    ├── errorHandler.ts
    └── helpers.ts
```

### 14. **UI/UX Enhancements**

**A. Loading States**
```javascript
// Use skeleton screens instead of spinners
import SkeletonPlaceholder from 'react-native-skeleton-placeholder';

const DeviceCardSkeleton = () => (
  <SkeletonPlaceholder>
    <View style={{ width: '100%', height: 120, borderRadius: 16 }} />
  </SkeletonPlaceholder>
);
```

**B. Offline Support**
```javascript
import NetInfo from '@react-native-community/netinfo';

const useNetworkStatus = () => {
  const [isConnected, setIsConnected] = useState(true);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsConnected(state.isConnected);
      
      if (!state.isConnected) {
        Toast.show({
          type: 'error',
          text1: 'No Internet Connection',
          text2: 'Please check your network',
        });
      }
    });

    return () => unsubscribe();
  }, []);

  return isConnected;
};
```

**C. Accessibility**
```javascript
// Add accessibility labels
<TouchableOpacity
  accessible={true}
  accessibilityLabel="Unlock door"
  accessibilityHint="Sends unlock command to your smart box"
  accessibilityRole="button"
>
  <Text>Unlock</Text>
</TouchableOpacity>
```

### 15. **Security Hardening**

**A. Certificate Pinning (Production)**
```javascript
// react-native.config.js
module.exports = {
  dependencies: {
    'react-native-ssl-pinning': {
      platforms: {
        android: null,
        ios: null,
      },
    },
  },
};

// Usage
import { fetch } from 'react-native-ssl-pinning';

fetch('https://api.yourapp.com/data', {
  method: 'GET',
  sslPinning: {
    certs: ['cert1', 'cert2'], // Add your certificates
  },
});
```

**B. Secure Biometric Authentication**
```javascript
import * as LocalAuthentication from 'expo-local-authentication';

const useBiometrics = () => {
  const authenticate = async () => {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();

    if (!hasHardware || !isEnrolled) {
      return { success: false, reason: 'not_available' };
    }

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Authenticate to unlock',
      fallbackLabel: 'Use passcode',
    });

    return { success: result.success };
  };

  return { authenticate };
};
```

**C. Prevent Screenshots (Sensitive Screens)**
```javascript
import { preventScreenCapture, allowScreenCapture } from 'expo-screen-capture';

useEffect(() => {
  preventScreenCapture();
  return () => allowScreenCapture();
}, []);
```

---

## 📊 MONITORING & ANALYTICS

### 16. **Add Crash Reporting**
```javascript
// App.js
import * as Sentry from 'sentry-expo';

Sentry.init({
  dsn: 'YOUR_SENTRY_DSN',
  enableInExpoDevelopment: false,
  debug: __DEV__,
});

// Track custom events
Sentry.captureMessage('User locked device', {
  level: 'info',
  extra: { deviceSerial: userInfo.device_serial },
});
```

### 17. **Analytics Integration**
```javascript
import * as Analytics from 'expo-firebase-analytics';

// Track screen views
Analytics.logEvent('screen_view', {
  screen_name: 'DevicesScreen',
  screen_class: 'DevicesScreen',
});

// Track user actions
Analytics.logEvent('unlock_device', {
  device_serial: userInfo.device_serial,
  timestamp: Date.now(),
});
```

---

## 🎨 DESIGN SYSTEM

### 18. **Create a Theme System**
```javascript
// theme/index.js
export const theme = {
  colors: {
    primary: '#2563eb',
    secondary: '#4f46e5',
    success: '#10b981',
    error: '#ef4444',
    warning: '#f59e0b',
    background: {
      primary: '#111827',
      secondary: '#1f2937',
      card: '#374151',
    },
    text: {
      primary: '#f9fafb',
      secondary: '#9ca3af',
      disabled: '#6b7280',
    },
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
  typography: {
    h1: { fontSize: 32, fontWeight: 'bold' },
    h2: { fontSize: 24, fontWeight: 'bold' },
    body: { fontSize: 16, fontWeight: 'normal' },
    caption: { fontSize: 12, fontWeight: 'normal' },
  },
  borderRadius: {
    sm: 8,
    md: 12,
    lg: 16,
    full: 9999,
  },
};

// Usage in components
import { theme } from '../theme';

const styles = StyleSheet.create({
  button: {
    backgroundColor: theme.colors.primary,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
  },
});
```

---

## 🚀 DEPLOYMENT & CI/CD

### 19. **EAS Build Pipeline**
```yaml
# .github/workflows/build.yml
name: Build and Deploy

on:
  push:
    branches: [main, develop]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node
        uses: actions/setup-node@v3
        with:
          node-version: 18
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run tests
        run: npm test
      
      - name: Setup Expo
        uses: expo/expo-github-action@v8
        with:
          expo-version: latest
          token: ${{ secrets.EXPO_TOKEN }}
      
      - name: Build Android APK
        run: eas build --platform android --profile preview --non-interactive
```

### 20. **Environment Configuration**
```javascript
// .env.development
API_URL=http://192.168.31.24:5000
CONTROL_URL=ws://192.168.31.24:3335
SENTRY_DSN=

// .env.production
API_URL=https://api.production.com
CONTROL_URL=wss://control.production.com
SENTRY_DSN=https://...
```

---

## 📝 DOCUMENTATION NEEDS

1. **API Documentation** - Document all endpoints
2. **Architecture Decision Records (ADRs)** - Document major decisions
3. **Setup Guide** - Complete setup instructions
4. **Contributing Guide** - For team collaboration
5. **User Manual** - End-user documentation

---

## 🔧 IMMEDIATE ACTION ITEMS

### Priority 1 (This Week)
- [ ] Move tokens to SecureStore
- [ ] Implement proper environment variables
- [ ] Add stronger password validation
- [ ] Fix WebSocket memory leaks
- [ ] Add global error handling

### Priority 2 (Next Sprint)
- [ ] Refactor API calls into service layer
- [ ] Implement custom WebSocket hook
- [ ] Add offline support
- [ ] Create reusable validation utilities
- [ ] Set up Sentry for crash reporting

### Priority 3 (Next Month)
- [ ] TypeScript migration
- [ ] Add comprehensive testing
- [ ] Implement state management (Zustand/Redux)
- [ ] Create design system/theme
- [ ] Set up CI/CD pipeline

---

## 💡 SPECIFIC FILE IMPROVEMENTS

### DevicesScreen.js
```javascript
// BEFORE: Hardcoded HTML with WebSocket URL
const PLAYER_HTML = `
  <script>
    const ws = new WebSocket("ws://192.168.31.24:3000");
  </script>
`;

// AFTER: Use configuration
import ENV from '../config/env';

const getPlayerHTML = (relayUrl) => `
  <html>
    <head>
      <script src="https://cdn.jsdelivr.net/npm/jmuxer/dist/jmuxer.min.js"></script>
    </head>
    <body>
      <video id="player" autoplay muted playsinline></video>
      <script>
        const jmuxer = new JMuxer({
          node: 'player',
          mode: 'video',
          flushingTime: 0,
          fps: 15,
        });
        
        const ws = new WebSocket("${relayUrl}");
        ws.binaryType = 'arraybuffer';
        
        ws.onmessage = (event) => {
          jmuxer.feed({ video: new Uint8Array(event.data) });
        };
        
        ws.onerror = (error) => {
          window.ReactNativeWebView?.postMessage(JSON.stringify({
            type: 'error',
            message: 'Stream connection failed'
          }));
        };
      </script>
    </body>
  </html>
`;

// Usage
<WebView
  source={{ html: getPlayerHTML(ENV.relayUrl) }}
  onMessage={(event) => {
    const data = JSON.parse(event.nativeEvent.data);
    if (data.type === 'error') {
      Toast.show({ type: 'error', text1: data.message });
    }
  }}
/>
```

### AuthContext.js
```javascript
// Add refresh token logic
const refreshAccessToken = async () => {
  try {
    const refreshToken = await SecureStore.getItemAsync('refreshToken');
    const response = await authAPI.refreshToken(refreshToken);
    
    await SecureStore.setItemAsync('userToken', response.data.accessToken);
    setUserToken(response.data.accessToken);
    
    return response.data.accessToken;
  } catch (error) {
    logout(true);
    throw error;
  }
};

// Auto-refresh before expiration
useEffect(() => {
  if (!userToken) return;

  const decoded = jwtDecode(userToken);
  const expiresIn = decoded.exp * 1000 - Date.now();
  const refreshTime = expiresIn - 5 * 60 * 1000; // Refresh 5 min before expiry

  if (refreshTime > 0) {
    const timeout = setTimeout(refreshAccessToken, refreshTime);
    return () => clearTimeout(timeout);
  }
}, [userToken]);
```

---

## 🎯 PERFORMANCE BENCHMARKS

Set targets for key metrics:
- **App Launch Time:** < 2 seconds
- **Screen Transition:** < 300ms
- **API Response Time:** < 1 second
- **WebSocket Reconnection:** < 3 seconds
- **Memory Usage:** < 150MB
- **Bundle Size:** < 20MB

---

## CONCLUSION

Your app has a solid foundation, but needs significant improvements in:
1. **Security** (critical) - Token storage, API protection
2. **Architecture** - Service layer, state management, error handling
3. **Code Quality** - TypeScript, testing, documentation
4. **Performance** - Memoization, code splitting, optimizations
5. **Maintainability** - Folder structure, design system, utilities

Prioritize the critical security fixes first, then systematically work through the architectural improvements. The suggested refactors will make your codebase more scalable, testable, and maintainable.
