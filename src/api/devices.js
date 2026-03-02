import api from './index';

export const deviceAPI = {
    getStatus: (serial) =>
        api.get(`/api/devices/${serial}`),

    sendCommand: (serial, command) =>
        api.post(`/api/devices/${serial}/command`, { action: command }),
};
