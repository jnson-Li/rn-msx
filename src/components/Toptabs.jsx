import React, { useState, useRef, useEffect, useCallback } from 'react'
import { View, Text, Pressable, Animated, StyleSheet, ScrollView } from 'react-native'
import { useSelector } from 'react-redux'

const TopTabs = ({
    tabs = [],
    children = [],
    initial = 0,
    rightChildren,
    onChange,
    shouldAnimate = true,
    ...props
}) => {
    const theme = useSelector((state) => state.user.theme)
    const [activeIndex, setActiveIndex] = useState(Math.min(initial, tabs.length - 1))
    const [containerLayouts, setContainerLayouts] = useState(
        Array(tabs.length).fill({ x: 0, width: 0 }),
    )
    const [textLayouts, setTextLayouts] = useState(Array(tabs.length).fill({ width: 0 }))
    const underlineLeft = useRef(new Animated.Value(0)).current
    const underlineWidth = useRef(new Animated.Value(0)).current
    const scrollViewRef = useRef()
    const isFirstRender = useRef(true)

    const handlePress = useCallback(
        (index) => {
            setActiveIndex(index)
            onChange?.(index)
        },
        [onChange],
    )

    // 更新下划线位置
    useEffect(() => {
        if (containerLayouts[activeIndex]?.width && textLayouts[activeIndex]?.width) {
            const { x: containerX, width: containerWidth } = containerLayouts[activeIndex]

            const { width: textWidth } = textLayouts[activeIndex]
            const textStartX = containerX + (containerWidth - textWidth) / 2
            const underlineX = textStartX
            if (isFirstRender.current) {
                // 只有第一次直接 set
                underlineLeft.setValue(underlineX)
                underlineWidth.setValue(textWidth)
                isFirstRender.current = false
            } else if (shouldAnimate) {
                Animated.parallel([
                    Animated.timing(underlineLeft, {
                        toValue: underlineX,
                        damping: 10,
                        duration: 300,
                        useNativeDriver: false,
                    }),
                    Animated.timing(underlineWidth, {
                        toValue: textWidth,
                        damping: 10,
                        duration: 300,
                        useNativeDriver: false,
                    }),
                ]).start()
            } else {
                underlineLeft.setValue(underlineX)
                underlineWidth.setValue(textWidth)
            }
        }
    }, [activeIndex, containerLayouts, textLayouts, shouldAnimate])

    // 滚动到当前 Tab
    useEffect(() => {
        if (scrollViewRef.current && containerLayouts[activeIndex]?.x) {
            scrollViewRef.current.scrollTo({
                x: containerLayouts[activeIndex].x - 10, // 减去 padding
                animated: true,
            })
        }
    }, [activeIndex, containerLayouts])

    return (
        <>
            <View className={`flex-row items-center justify-between ${props.className}`}>
                <ScrollView
                    ref={scrollViewRef}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.contentContainer}
                >
                    {tabs.map((tab, index) => (
                        <Pressable
                            key={index}
                            onPress={() => {
                                // setActiveIndex(index)
                                // onChange?.(index)
                                handlePress(index)
                            }}
                            onLayout={(e) => {
                                const { x, width } = e.nativeEvent.layout
                                setContainerLayouts((prev) => {
                                    const updated = [...prev]
                                    updated[index] = {
                                        x,
                                        width: width,
                                    }
                                    return updated
                                })
                            }}
                            className={`flex-row`}
                            style={{
                                paddingBottom: 10,
                                alignItems: 'center',
                                justifyContent: 'center',
                                paddingHorizontal: 10,
                            }}
                        >
                            <Text
                                onLayout={(e) => {
                                    const { width } = e.nativeEvent.layout
                                    setTextLayouts((prev) => {
                                        const updated = [...prev]
                                        updated[index] = { width }

                                        return updated
                                    })
                                }}
                                className={`font-bold ${props.topTabsText || 'text-[18px]'} ${
                                    activeIndex === index
                                        ? 'text-[--color-text]'
                                        : 'text-[--color-text-subtle]'
                                }`}
                            >
                                {tab}
                            </Text>
                        </Pressable>
                    ))}
                    <Animated.View
                        style={{
                            position: 'absolute',
                            bottom: 0,
                            left: underlineLeft,
                            width: underlineWidth,
                            height: 2,
                            backgroundColor: theme == 'light' ? '#000' : '#fff',
                        }}
                    />
                </ScrollView>
                {rightChildren && <>{rightChildren}</>}
            </View>
            <View className="flex-1 mt-4">{children[activeIndex] || null}</View>
        </>
    )
}

const styles = StyleSheet.create({
    contentContainer: {
        padding: 8,
        paddingLeft: 0,
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
    },
})

export default TopTabs
