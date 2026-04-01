import React, { useEffect, useMemo, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import AlignAndroidText from '@/components/AlignAndroidText'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const clampIndex = (index, count) => Math.max(0, Math.min(index, Math.max(0, count - 1)))

export default function ButtonTabs({
    options = [],
    children,
    initial = 0,
    onChange,
    className = '',
}) {
    const tabCount = Math.max(1, options.length)
    const normalizedInitial = useMemo(() => clampIndex(initial, tabCount), [initial, tabCount])
    const [selected, setSelected] = useState(normalizedInitial)
    const sliderIndex = useSharedValue(normalizedInitial)
    const containerWidth = useSharedValue(0)

    useEffect(() => {
        setSelected(normalizedInitial)
        sliderIndex.value = normalizedInitial
    }, [normalizedInitial, sliderIndex])

    const onContainerLayout = (e) => {
        const width = e.nativeEvent.layout.width || 0
        containerWidth.value = width
    }

    const handlePress = (index) => {
        if (index === selected) return
        setSelected(index)
        sliderIndex.value = withSpring(index, { damping: 18, stiffness: 150 })
        onChange?.(index)
    }

    const sliderStyle = useAnimatedStyle(() => {
        const tabWidth = containerWidth.value && tabCount > 0 ? containerWidth.value / tabCount : 0
        return {
            width: tabWidth,
            transform: [{ translateX: sliderIndex.value * tabWidth }],
        }
    })

    const sliderColor = selected === 0 ? '#00C805' : ''

    return (
        <>
            <View
                onLayout={onContainerLayout}
                style={styles.container}
                className={`bg-[--background-color-bg-rh] ${className}`}
            >
                <View style={styles.row}>
                    <Animated.View
                        pointerEvents="none"
                        style={[styles.slider, sliderStyle, { backgroundColor: sliderColor }]}
                    />

                    {options.map((text, index) => (
                        <Pressable
                            key={`${text}-${index}`}
                            onPress={() => handlePress(index)}
                            style={[styles.tab, styles.flexTab]}
                        >
                            <AlignAndroidText
                                className={`${selected === index ? 'text-[--color-text]' : 'text-[--color-text-subtle]'} font-medium`}
                                style={styles.tabText}
                                fontWeight="medium"
                            >
                                {text}
                            </AlignAndroidText>
                        </Pressable>
                    ))}
                </View>
            </View>

            <View style={styles.content}>
                {Array.isArray(children) ? children[selected] : children}
            </View>
        </>
    )
}

const styles = StyleSheet.create({
    container: {
        padding: proportionalScale(4),
        marginTop: proportionalVerticalScale(12),
        marginBottom: proportionalVerticalScale(8),
        borderRadius: proportionalScale(8),
    },
    row: {
        position: 'relative',
        flexDirection: 'row',
        overflow: 'hidden',
        alignItems: 'center',
        borderRadius: proportionalScale(8),
        minHeight: proportionalVerticalScale(40),
    },
    slider: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        borderRadius: proportionalScale(8),
    },
    tab: {
        zIndex: 1,
        minHeight: proportionalVerticalScale(40),
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: proportionalVerticalScale(8),
        paddingHorizontal: proportionalScale(6),
    },
    flexTab: {
        flex: 1,
    },
    tabText: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(20),
    },
    content: {
        marginTop: proportionalVerticalScale(6),
    },
})
