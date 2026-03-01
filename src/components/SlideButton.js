import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, PanResponder, Dimensions } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

const BUTTON_HEIGHT = 60;
const BUTTON_PADDING = 5;
const SWIPEABLE_DIMENSIONS = BUTTON_HEIGHT - 2 * BUTTON_PADDING;
const H_WAVE_RANGE = 130;

const SlideButton = ({ onSlideSuccess, label = 'Slide to Unlock', color = '#10b981', ...props }) => {
    const [toggled, setToggled] = useState(false);

    // Animation Values
    const drag = useRef(new Animated.Value(0)).current;
    const opacity = useRef(new Animated.Value(1)).current;

    const panResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onPanResponderGrant: () => {
                // Dim the text while dragging
                Animated.timing(opacity, {
                    toValue: 0.5,
                    duration: 200,
                    useNativeDriver: true,
                }).start();
            },
            onPanResponderMove: (_, gestureState) => {
                // Constrain drag to horizontal positive only
                if (gestureState.dx > 0 && gestureState.dx <= H_WAVE_RANGE) {
                    drag.setValue(gestureState.dx);
                }
            },
            onPanResponderRelease: (_, gestureState) => {
                if (gestureState.dx >= H_WAVE_RANGE) {
                    // Success Threshold Met
                    setToggled(true);
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

                    // Snap to end
                    Animated.timing(drag, {
                        toValue: H_WAVE_RANGE,
                        duration: 100,
                        useNativeDriver: true,
                    }).start(() => {
                        onSlideSuccess();
                        // Reset after delay (simulating momentary toggle)
                        setTimeout(() => reset(), 2000);
                    });
                } else {
                    // Reset (Snap back)
                    reset();
                }
            },
        })
    ).current;

    const reset = () => {
        setToggled(false);
        Animated.spring(drag, {
            toValue: 0,
            useNativeDriver: true,
        }).start();
        Animated.timing(opacity, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
        }).start();
    };

    return (
        <View style={[styles.container, { backgroundColor: '#f3f4f6' }, props.containerStyle]}>
            {/* Background Text */}
            <Animated.View style={[styles.textContainer, { opacity }]}>
                <Text style={[styles.text, props.textStyle]}>{toggled ? 'Success!' : label}</Text>
            </Animated.View>

            {/* Draggable Thumb */}
            <Animated.View
                style={{
                    transform: [{ translateX: drag }],
                }}
                {...panResponder.panHandlers}
            >
                <View style={[styles.thumb, { backgroundColor: toggled ? color : '#fff' }]}>
                    <MaterialCommunityIcons
                        name={toggled ? "check" : "chevron-right"}
                        size={30}
                        color={toggled ? "#fff" : color}
                    />
                </View>
            </Animated.View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        height: BUTTON_HEIGHT,
        borderRadius: BUTTON_HEIGHT / 2,
        padding: BUTTON_PADDING,
        width: '100%',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: '#e5e7eb',
        marginVertical: 10,
        backgroundColor: '#f3f4f6',
        overflow: 'hidden'
    },
    thumb: {
        width: SWIPEABLE_DIMENSIONS,
        height: SWIPEABLE_DIMENSIONS,
        borderRadius: SWIPEABLE_DIMENSIONS / 2,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2,
        shadowRadius: 2,
    },
    textContainer: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: -1,
    },
    text: {
        color: '#9ca3af',
        fontWeight: 'bold',
        fontSize: 16,
        textTransform: 'uppercase',
        letterSpacing: 1,
    }
});

export default SlideButton;
