import Toast from 'react-native-toast-message';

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
    } else if (error.message) {
        userMessage = error.message;
    }

    Toast.show({
        type: 'error',
        text1: 'Error',
        text2: userMessage,
        visibilityTime: 4000,
    });
};
