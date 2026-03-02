import React, { useContext, useState } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
    ScrollView,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Toast from 'react-native-toast-message';
import { useAuthStore } from '../store/useAuthStore';
import { validatePassword } from '../utils/validation';

const RegisterScreen = ({ navigation }) => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [serial, setSerial] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [errors, setErrors] = useState({});
    const register = useAuthStore(state => state.register);
    const isLoading = useAuthStore(state => state.isLoading);

    // Validation Functions
    const validate = () => {
        const newErrors = {};

        if (!name.trim()) newErrors.name = "Name is required";

        if (!email.trim()) {
            newErrors.email = "Email is required";
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            newErrors.email = "Invalid email format";
        }

        if (!phone.trim()) {
            newErrors.phone = "Phone is required";
        } else if (!/^\d{10}$/.test(phone.replace(/\D/g, ''))) {
            newErrors.phone = "Enter a valid 10-digit phone";
        }

        if (!serial.trim()) {
            newErrors.serial = "Device serial is required";
        } else if (!/^SN-?[A-Z0-9]{3,12}$/i.test(serial)) {
            newErrors.serial = "Format: SN followed by ID (e.g., SN025 or SN-00764BE81F84)";
        }

        if (!password) {
            newErrors.password = "Password is required";
        } else {
            const pwdError = validatePassword(password);
            if (pwdError) {
                newErrors.password = pwdError;
            }
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleRegister = async () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

        if (!validate()) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            return;
        }

        try {
            await register(name, email, phone, serial.toUpperCase(), password);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            Toast.show({ type: 'success', text1: 'Account Created!', text2: 'Please login to continue.' });
            navigation.navigate('Login');
        } catch (e) {
            Toast.show({ type: 'error', text1: 'Registration Failed', text2: e.message });
        }
    };

    const renderInput = (icon, placeholder, value, setter, options = {}) => {
        const fieldKey = options.key || placeholder.toLowerCase().split(' ')[0];
        const hasError = errors[fieldKey];

        return (
            <View style={styles.inputContainer}>
                <View style={[styles.inputWrapper, hasError && styles.inputError]}>
                    <MaterialCommunityIcons name={icon} size={20} color={hasError ? '#ef4444' : '#6b7280'} style={styles.inputIcon} />
                    <TextInput
                        style={styles.input}
                        placeholder={placeholder}
                        placeholderTextColor="#6b7280"
                        value={value}
                        onChangeText={(text) => {
                            setter(text);
                            if (errors[fieldKey]) {
                                setErrors(prev => ({ ...prev, [fieldKey]: null }));
                            }
                        }}
                        autoCapitalize={options.autoCapitalize || 'none'}
                        keyboardType={options.keyboardType || 'default'}
                        secureTextEntry={options.secureTextEntry && !showPassword}
                        accessibilityLabel={placeholder}
                    />
                    {options.secureTextEntry && (
                        <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
                            <MaterialCommunityIcons
                                name={showPassword ? "eye-off-outline" : "eye-outline"}
                                size={22}
                                color="#6b7280"
                            />
                        </TouchableOpacity>
                    )}
                </View>
                {hasError && <Text style={styles.errorText}>{hasError}</Text>}
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
            <StatusBar style="light" />
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Back Button */}
                    <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
                        <MaterialCommunityIcons name="arrow-left" size={24} color="#f9fafb" />
                    </TouchableOpacity>

                    {/* Header */}
                    <View style={styles.header}>
                        <Text style={styles.title}>Create Account</Text>
                        <Text style={styles.subtitle}>Join the smart security revolution</Text>
                    </View>

                    {/* Form */}
                    <View style={styles.form}>
                        {renderInput('account-outline', 'Full Name', name, setName, { key: 'name', autoCapitalize: 'words' })}
                        {renderInput('email-outline', 'Email Address', email, setEmail, { key: 'email', keyboardType: 'email-address' })}
                        {renderInput('phone-outline', 'Phone Number', phone, setPhone, { key: 'phone', keyboardType: 'phone-pad' })}
                        {renderInput('barcode-scan', 'Device Serial (e.g., SN025)', serial, setSerial, { key: 'serial', autoCapitalize: 'characters' })}
                        {renderInput('lock-outline', 'Password', password, setPassword, { key: 'password', secureTextEntry: true })}

                        <TouchableOpacity
                            style={[styles.button, isLoading && styles.buttonDisabled]}
                            onPress={handleRegister}
                            disabled={isLoading}
                            activeOpacity={0.8}
                        >
                            {isLoading ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <Text style={styles.buttonText}>Create Account</Text>
                            )}
                        </TouchableOpacity>
                    </View>

                    {/* Footer Link */}
                    <View style={styles.footer}>
                        <Text style={styles.footerText}>Already have an account? </Text>
                        <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                            <Text style={styles.footerLink}>Sign In</Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#111827',
    },
    scrollContent: {
        flexGrow: 1,
        paddingHorizontal: 24,
        paddingBottom: 30,
    },
    backButton: {
        marginTop: 10,
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.1)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    header: {
        marginTop: 30,
        marginBottom: 30,
    },
    title: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#f9fafb',
    },
    subtitle: {
        fontSize: 16,
        color: '#9ca3af',
        marginTop: 8,
    },
    form: {
        gap: 16,
    },
    inputContainer: {
        marginBottom: 4,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1f2937',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#374151',
        paddingHorizontal: 14,
        height: 56,
    },
    inputError: {
        borderColor: '#ef4444',
    },
    inputIcon: {
        marginRight: 10,
    },
    input: {
        flex: 1,
        color: '#f9fafb',
        fontSize: 16,
    },
    eyeIcon: {
        padding: 5,
    },
    errorText: {
        color: '#ef4444',
        fontSize: 12,
        marginTop: 4,
        marginLeft: 4,
    },
    button: {
        backgroundColor: '#2563eb',
        height: 56,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 10,
        shadowColor: '#2563eb',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    buttonDisabled: {
        opacity: 0.7,
    },
    buttonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: 30,
    },
    footerText: {
        color: '#9ca3af',
        fontSize: 14,
    },
    footerLink: {
        color: '#60a5fa',
        fontSize: 14,
        fontWeight: 'bold',
    },
});

export default RegisterScreen;
