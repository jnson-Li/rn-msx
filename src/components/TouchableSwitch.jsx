import React, { memo, useEffect, useRef } from 'react'
import { Animated, Easing, Pressable, StyleSheet } from 'react-native'

const TouchableSwitch = ({
    isChecked = false,
    onToggle,
    containerWidth = 35,
    containerHeight = 18,
    toggleSize = 20,
    travelDistance = 18,
    animationDuration = 300,
    disabled = false,
}) => {
    const toggleAnim = useRef(new Animated.Value(isChecked ? 1 : 0)).current
    const bgColorAnim = useRef(new Animated.Value(isChecked ? 1 : 0)).current

    useEffect(() => {
        Animated.timing(toggleAnim, {
            toValue: isChecked ? 1 : 0,
            duration: animationDuration,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
        }).start()

        Animated.timing(bgColorAnim, {
            toValue: isChecked ? 1 : 0,
            duration: animationDuration,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: false,
        }).start()
    }, [animationDuration, bgColorAnim, isChecked, toggleAnim])

    const toggleTranslateX = toggleAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [1, travelDistance],
    })

    const bgInterpolate = bgColorAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['#ccc', '#4a99e9'],
    })

    const styles = StyleSheet.create({
        container: {
            width: containerWidth,
            height: containerHeight,
            borderRadius: 12,
            justifyContent: 'center',
            paddingHorizontal: 0,
        },
        toggle: {
            width: toggleSize,
            height: toggleSize,
            borderRadius: toggleSize / 2,
            backgroundColor: '#f5f5f5',
            elevation: 2,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 2,
            transform: [{ translateX: 1 }],
        },
    })

    return (
        <Pressable
            hitSlop={4}
            disabled={disabled}
            onPress={(event) => {
                event.stopPropagation?.()
                onToggle?.(!isChecked)
            }}
        >
            <Animated.View style={[styles.container, { backgroundColor: bgInterpolate }]}>
                <Animated.View
                    pointerEvents="none"
                    style={[
                        styles.toggle,
                        {
                            transform: [{ translateX: toggleTranslateX }],
                        },
                    ]}
                />
            </Animated.View>
        </Pressable>
    )
}

export default memo(TouchableSwitch)
