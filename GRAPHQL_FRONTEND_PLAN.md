# 📱 Mobile App GraphQL Migration Plan

You asked what changes will be made to the mobile app. Here is the strict breakdown.

## 1. New Dependencies
We are adding two libraries to `package.json`:
*   `@apollo/client`: The official React hook library (`useQuery`, `useMutation`).
*   `graphql`: The parser logic.

## 2. The Setup (`apollo.js`)
We will create a helper file `src/config/apollo.js`.
*   **Purpose**: It creates the "Client" that connects to `http://localhost:4000/`.
*   **Logic**: It replaces your old `API_URL` constant.

## 3. The Wrapper (`App.js`)
We must wrap the entire app in a **Provider**, just like `AuthProvider`.
```javascript
<ApolloProvider client={client}>
  <AuthProvider>
     <AppNav />
  </AuthProvider>
</ApolloProvider>
```
*   **Why?**: This allows any screen (Dashboard, Devices) to instantly access data without passing props down manually.

## 4. The Screens (Code Changes)

### **A. Dashboard Screen**
*   **Before**:
    ```javascript
    fetch(`${API_URL}/api/users/me`)
      .then(res => res.json())
      .then(data => setUser(data))
    ```
*   **After**:
    ```javascript
    const { loading, error, data } = useQuery(GET_USER_DATA);
    // data.me is automatically populated
    ```

### **B. Devices Screen (The Unlock Button)**
*   **Before**: `fetch('/api/unlock', { method: 'POST' })`
*   **After**:
    ```javascript
    const [unlockDevice] = useMutation(UNLOCK_DEVICE);
    unlockDevice({ variables: { serial: 'SN123' } });
    ```

## 5. Summary
The UI (Buttons, Colors) **does not change**.
Only the **Data Plumbing** changes.
*   **Result**: The app becomes faster and requires less code to maintain.
