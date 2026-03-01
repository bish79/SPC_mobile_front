import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, StyleSheet, View } from 'react-native';

const CustomButton = ({ title, onPress, isLoading, style, icon }) => {
    return (
        <TouchableOpacity
            onPress={onPress}
            style={[styles.button, style, isLoading && styles.disabledButton]}
            disabled={isLoading}
        >
            {isLoading ? (
                <ActivityIndicator color="#fff" />
            ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    {icon}
                    <Text style={styles.text}>{title}</Text>
                </View>
            )}
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    button: {
        backgroundColor: '#4f46e5',
        paddingVertical: 15,
        borderRadius: 12,
        alignItems: 'center',
        marginVertical: 10,
        shadowColor: "#4f46e5",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
        elevation: 6,
    },
    disabledButton: {
        opacity: 0.7,
    },
    text: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 16,
    }
});

export default CustomButton;
