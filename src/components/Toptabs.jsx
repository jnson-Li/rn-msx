import React, { useState, useRef, useEffect } from 'react'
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
    const [activeIndex, setActiveIndex] = useState(Math.min(initial, tabs.length - 1))
    const [containerLayouts, setContainerLayouts] = useState(
        Array(tabs.length).fill({ x: 0, width: 0 }),
    )
    const [textLayouts, setTextLayouts] = useState(Array(tabs.length).fill({ width: 0 }))
    const underlineLeft = useRef(new Animated.Value(0)).current
    const underlineWidth = useRef(new Animated.Value(0)).current
    const scrollViewRef = useRef()

    // 更新下划线位置
    useEffect(() => {
        if (containerLayouts[activeIndex]?.width && textLayouts[activeIndex]?.width) {
            const { x: containerX, width: containerWidth } = containerLayouts[activeIndex]
            const { width: textWidth } = textLayouts[activeIndex]
            const underlineX = containerX + (containerWidth - textWidth) / 2

            if (shouldAnimate) {
                Animated.parallel([
                    Animated.timing(underlineLeft, {
                        toValue: underlineX,
                        duration: 300,
                        useNativeDriver: false,
                    }),
                    Animated.timing(underlineWidth, {
                        toValue: textWidth,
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
                x: containerLayouts[activeIndex].x - 20,
                animated: true,
            })
        }
    }, [activeIndex, containerLayouts])

    return (
        <>
            <View className="flex-row items-center justify-between mx-1">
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
                                setActiveIndex(index)
                                onChange?.(index)
                            }}
                            onLayout={(e) => {
                                const layout = e.nativeEvent.layout
                                setContainerLayouts((prev) => {
                                    const updated = [...prev]
                                    updated[index] = layout
                                    return updated
                                })
                            }}
                            style={({ pressed }) => ({
                                opacity: pressed ? 0.6 : 1,
                                paddingBottom: 20,
                                marginRight: 20,
                                paddingRight: 20,
                            })}
                        >
                            <Text
                                onLayout={(e) => {
                                    const layout = e.nativeEvent.layout
                                    setTextLayouts((prev) => {
                                        const updated = [...prev]
                                        updated[index] = layout
                                        return updated
                                    })
                                }}
                                style={[
                                    styles.tabText,
                                    {
                                        color:
                                            activeIndex === index
                                                ? '--color-text'
                                                : '--color-text-subtle',
                                    },
                                ]}
                            >
                                {tab}
                            </Text>
                        </Pressable>
                    ))}
                    <Animated.View
                        style={[
                            styles.underline,
                            {
                                left: underlineLeft,
                                width: underlineWidth,
                            },
                        ]}
                    />
                </ScrollView>
                {rightChildren}
            </View>
            <View className="flex-1 mt-4">{children[activeIndex] || null}</View>
        </>
    )
}

const styles = StyleSheet.create({
    contentContainer: {
        padding: 8,
    },
    tabText: {
        fontSize: 18,
        fontWeight: 'bold',
        marginHorizontal: 10,
        marginVertical: 5,
    },
    underline: {
        position: 'absolute',
        bottom: 0,
        height: 2,
        backgroundColor: '#000',
    },
})

export default TopTabs
