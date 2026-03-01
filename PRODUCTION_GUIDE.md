# Mobile App Bundling and Production Guide

This guide explains the bundling process for your Expo/React Native app (`mobile_4`) and provides crucial best practices for scaling to a production APK/AAB without crashes.

---

## 🏗️ 1. The Bundling Process (Under the Hood)

When you run `npx expo start`, Metro Bundler runs locally. When you build an APK, a more complex process happens.

### **Phase A: JavaScript Bundling (Metro)**
1.  **Dependency Graph**: Metro scans your entry file (`index.js`/`App.js`) and recursively finds all imports (`import ... from ...`).
2.  **Transpilation (Babel)**: React Native doesn't run raw ES6/JSX code. Babel converts it into standard JavaScript that the Hermes engine can understand.
3.  **Serialization**: All your components, libraries, and logic are merged into a single optimized JavaScript file (the "JS Bundle").
4.  **Bytecode Compilation (Hermes)**: (Recommended) Instead of shipping text JS, your bundle is compiled into **Hermes Bytecode**. This makes the app start 2x-3x faster.

### **Phase B: Native Compilation (Android)**
1.  **Gradle Build**: Android's build system (Gradle) compiles the native Java/Kotlin code (from React Native and libraries like `react-native-reanimated`).
2.  **Asset Linking**: Images, fonts, and the JS Bundle are packed into the `assets/` folder of the APK.
3.  **Manifest Generation**: `AndroidManifest.xml` is created with your requested permissions (Camera, Internet, etc.).
4.  **Signing**: The APK is digitally signed using a Keystore (created by EAS or manually). Unsigned APKs cannot be installed.

---

## 🚀 2. How to Build (EAS - Expo Application Services)

The standard way to build `mobile_4` for production is **EAS Build**.

### Step 1: Install & Login
```bash
npm install -g eas-cli
eas login
```

### Step 2: Configure Build
Run inside `device_auth_cons/mobile_4`:
```bash
eas build:configure
```
*   Select **Android**.
*   This creates `eas.json`.

### Step 3: Create the APK
To build a testable APK (installable on your phone):
```bash
eas build -p android --profile preview
```

To build for Google Play Store (AAB format):
```bash
eas build -p android --profile production
```

---

## 🛡️ 3. Critical Knowledge for Production (Scanning & Stability)

Before you ship to users, you must understand these concepts to prevent crashes.

### **A. API & Network Security (The #1 Crash Reason)**
*   **Cleartext Traffic**: In `Dev`, `http://` works. In `Prod`, Android **BLOCKS** HTTP by default.
    *   *Fix*: Ensure you use `https://` for your backend, OR enable `cleartextTrafficPermitted` in `app.json` (not recommended for final prod).
*   **Localhost**: Your phone cannot reach `localhost`. Hardcoding `192.168.x.x` works at home but FAILS for customers.
    *   *Fix*: You MUST host your backend on the cloud (AWS/Render/DigitalOcean).

### **B. Permission Handling**
*   **Runtime Permissions**: You cannot just list "Camera" in `app.json`. You must **ask** the user in the code.
    *   *Crash Risk*: If you try to open the camera without the user saying "Allow", the app **will crash immediately**.
    *   *Code Limit*: Always check `status === 'granted'` before mounting `<Camera />`.

### **C. OTA Updates vs. Native Changes**
*   **Over-The-Air (OTA)**: You can push JS changes (text adjustments, logic fixes) instantly using `eas update`.
*   **Native Code**: If you install a new library that uses Native Code (e.g., `expo-camera`, `react-native-maps`), you **CANNOT** just update via OTA. You **MUST** rebuild the entire APK/AAB and resubmit to the Store.
    *   *Crash Risk*: If JS calls a new Native Module that doesn't exist in the old APK binary, the app crashes.

### **D. Error Boundaries**
*   In Dev, you see a Red Box. In Prod, the app just disappears (White Screen of Death).
*   *Requirement*: Wrap your app in a logical `try/catch` or an Error Boundary component so users see "Something went wrong" instead of a crash.

### **E. Memory Management (Images & Lists)**
*   **FlatList**: Never use `ScrollView` for long lists (100+ items). It renders everything at once and crashes low-end phones (OOM - Out Of Memory). Use `FlatList`.
*   **Images**: Don't load 4K images into a 100x100 thumbnail. Cache images properly.

---

## 📋 Checklist Before Building APK

1.  [ ] **Environments**: Switch `API_URL` to your Production URL (HTTPS).
2.  [ ] **Remove Logs**: Remove `console.log` statements (they slow down the app).
3.  [ ] **Version Bump**: Update `version` in `app.json` (1.0.0 -> 1.0.1).
4.  [ ] **Test on Device**: Test a "Release Variant" locally before uploading.
    *   `npx expo run:android --variant release`

