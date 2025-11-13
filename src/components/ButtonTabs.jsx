import React, { useState } from 'react'
import { View, Pressable, Text, LayoutChangeEvent, StyleSheet } from 'react-native'
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'
import AlignAndroidText from '@/components/AlignAndroidText'

export default function ButtonTabs({
    options = [],
    children,
    initial = 0,
    onChange,
    className = '',
}) {
    const tabCount = Math.max(1, options.length)
    const [selected, setSelected] = useState(Math.max(0, Math.min(initial, tabCount - 1)))
    const { theme } = useSelector((state) => state.user)

    // 共享值：存储索引（0..n-1）与容器宽（px）
    const sliderIndex = useSharedValue(selected) // 用于动画（UI 线程）
    const containerWidth = useSharedValue(0) // 容器宽度（px）

    // 设置容器宽（在 onLayout 中写入 shared value）
    const onContainerLayout = (e) => {
        const w = e.nativeEvent.layout.width || 0
        containerWidth.value = w
    }

    const handlePress = (i) => {
        if (i === selected) return
        setSelected(i)
        sliderIndex.value = withSpring(i, { damping: 18, stiffness: 150 })
        onChange?.(i)
    }

    // Animated style for slider: compute width and translateX on UI thread only
    const sliderStyle = useAnimatedStyle(() => {
        const w = containerWidth.value && tabCount > 0 ? containerWidth.value / tabCount : 0
        return {
            width: w,
            transform: [{ translateX: sliderIndex.value * w }],
        }
    })

    // Thumb border color depend on selected tab? If you need different color,
    // you can compute in React render (no SharedValue access), here we pick color based on selected.
    const sliderColor = selected === 0 ? '#3B8356' : '#BE3437' // 仅示例，按需替换

    return (
        <>
            <View
                onLayout={onContainerLayout}
                style={[
                    styles.container,
                    { backgroundColor: jsTheme[theme].colorBackgroundPrimary100 },
                ]}
            >
                <View style={styles.row}>
                    <Animated.View
                        style={[styles.slider, sliderStyle, { backgroundColor: sliderColor }]}
                    />
                    {options.map((text, i) => (
                        <Pressable
                            key={i}
                            onPress={() => handlePress(i)}
                            style={[styles.tab, { flex: 1 }]}
                        >
                            <AlignAndroidText
                                className={`${selected === i ? 'text-[--color-text]' : 'text-[--color-text-subtle]'} font-medium text-[14px]`}
                                fontWeight="medium"
                            >
                                {text}
                            </AlignAndroidText>
                        </Pressable>
                    ))}
                </View>
            </View>

            <View style={{ marginTop: 6 }}>
                {Array.isArray(children) ? children[selected] : children}
            </View>
        </>
    )
}

const styles = StyleSheet.create({
    container: {
        padding: 4,
        marginTop: 12,
        marginBottom: 8,
        borderRadius: 999,
    },
    row: {
        position: 'relative',
        flexDirection: 'row',
        overflow: 'hidden',
        borderRadius: 999,
        alignItems: 'center',
    },
    slider: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        borderRadius: 999,
    },
    tab: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 8,
        paddingHorizontal: 6,
        zIndex: 1, // 保证文字在滑块之上
    },
})
