import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Dimensions,
    Animated,
    Easing
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import LottieView from 'lottie-react-native';

const { width, height } = Dimensions.get('window');
const APP_VERSION = "1.0.0";

// Feature Highlights Data
const features = [
    { icon: 'video-outline', label: 'Live Feed' },
    { icon: 'bell-ring-outline', label: 'Alerts' },
    { icon: 'lock-outline', label: 'Remote Lock' },
];

const WelcomeScreen = ({ navigation }) => {
    // Animation Values
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(50)).current;
    const glowScale = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        // Content Fade-In
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 800,
                useNativeDriver: true,
            }),
            Animated.timing(slideAnim, {
                toValue: 0,
                duration: 800,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
            }),
        ]).start();

        // Pulsing Glow Animation (Looping)
        Animated.loop(
            Animated.sequence([
                Animated.timing(glowScale, {
                    toValue: 1.2,
                    duration: 3000,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
                Animated.timing(glowScale, {
                    toValue: 1,
                    duration: 3000,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
            ])
        ).start();
    }, []);

    const handleButtonPress = (screen) => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        navigation.navigate(screen);
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
            <StatusBar style="light" />

            {/* Animated Background Glows */}
            <Animated.View style={[styles.glowContainer]}>
                <Animated.View style={[styles.blueGlow, { transform: [{ scale: glowScale }] }]} />
                <Animated.View style={[styles.purpleGlow, { transform: [{ scale: glowScale }] }]} />
            </Animated.View>

            {/* Content Container */}
            <Animated.View style={[styles.content, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>

                {/* Lottie Animation */}
                <View style={styles.lottieContainer}>
                    <LottieView
                        source={require('../../assets/welcome_animation.json')}
                        autoPlay
                        loop
                        style={styles.lottie}
                    />
                </View>

                {/* Text Area */}
                <View style={styles.textArea}>
                    <Text style={styles.title}>Secure Your</Text>
                    <Text style={styles.titleHighlight}>Deliveries</Text>
                    <Text style={styles.subtitle}>
                        Smart protection for your parcels with real-time monitoring and secure access.
                    </Text>
                </View>

                {/* Feature Highlights */}
                <View style={styles.featuresRow}>
                    {features.map((feature, index) => (
                        <View key={index} style={styles.featureItem}>
                            <View style={styles.featureIconContainer}>
                                <MaterialCommunityIcons name={feature.icon} size={24} color="#60a5fa" />
                            </View>
                            <Text style={styles.featureLabel}>{feature.label}</Text>
                        </View>
                    ))}
                </View>

                {/* Buttons */}
                <View style={styles.buttonContainer}>
                    <TouchableOpacity
                        style={[styles.button, styles.loginButton]}
                        onPress={() => handleButtonPress('Login')}
                        activeOpacity={0.8}
                    >
                        <Text style={styles.loginButtonText}>Login</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.button, styles.registerButton]}
                        onPress={() => handleButtonPress('Register')}
                        activeOpacity={0.8}
                    >
                        <Text style={styles.registerButtonText}>Sign Up</Text>
                    </TouchableOpacity>
                </View>

                {/* Version Tag */}
                <Text style={styles.versionTag}>v{APP_VERSION} • © 2026 SmartBox</Text>
            </Animated.View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#111827',
    },
    glowContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        overflow: 'hidden',
    },
    blueGlow: {
        position: 'absolute',
        top: -100,
        right: -50,
        width: 300,
        height: 300,
        borderRadius: 150,
        backgroundColor: '#4f46e5',
        opacity: 0.25,
    },
    purpleGlow: {
        position: 'absolute',
        bottom: 100,
        left: -50,
        width: 300,
        height: 300,
        borderRadius: 150,
        backgroundColor: '#7c3aed',
        opacity: 0.25,
    },
    content: {
        flex: 1,
        justifyContent: 'space-between',
        paddingVertical: 20,
        paddingHorizontal: 24,
    },
    lottieContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        maxHeight: height * 0.35,
    },
    lottie: {
        width: width * 0.8,
        height: height * 0.35,
    },
    textArea: {
        marginBottom: 20,
        alignItems: 'center',
    },
    title: {
        fontSize: 36,
        fontWeight: 'bold',
        color: '#ffffff',
        textAlign: 'center',
    },
    titleHighlight: {
        fontSize: 36,
        fontWeight: 'bold',
        color: '#60a5fa',
        textAlign: 'center',
        textShadowColor: 'rgba(96, 165, 250, 0.6)',
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 25,
    },
    subtitle: {
        fontSize: 16,
        color: '#9ca3af',
        textAlign: 'center',
        marginTop: 12,
        paddingHorizontal: 10,
        lineHeight: 24,
    },
    featuresRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginBottom: 30,
        paddingHorizontal: 10,
    },
    featureItem: {
        alignItems: 'center',
    },
    featureIconContainer: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: 'rgba(96, 165, 250, 0.15)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
        borderWidth: 1,
        borderColor: 'rgba(96, 165, 250, 0.3)',
    },
    featureLabel: {
        color: '#d1d5db',
        fontSize: 12,
        fontWeight: '600',
    },
    buttonContainer: {
        width: '100%',
        gap: 16,
    },
    button: {
        width: '100%',
        height: 56,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loginButton: {
        backgroundColor: '#2563eb',
        shadowColor: '#2563eb',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
        elevation: 8,
    },
    loginButtonText: {
        color: '#ffffff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    registerButton: {
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.2)',
    },
    registerButtonText: {
        color: '#ffffff',
        fontSize: 18,
        fontWeight: '600',
    },
    versionTag: {
        textAlign: 'center',
        color: '#4b5563',
        fontSize: 11,
        marginTop: 20,
    },
});

export default WelcomeScreen;
