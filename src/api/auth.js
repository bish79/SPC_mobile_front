import api from './index';

export const authAPI = {
    login: (email, password) =>
        api.post('/api/login', {
            email: email.trim(),
            device_passcode: password.trim()
        }),

    register: (name, email, phone, serial, password) =>
        api.post('/api/register', {
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim(),
            device_serial: serial.trim(),
            device_passcode: password.trim(),
        }),

    refreshToken: () =>
        api.post('/api/refresh'),
};
