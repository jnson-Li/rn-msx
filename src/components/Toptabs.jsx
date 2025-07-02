import React, { useState, useRef, useEffect } from 'react'
import { View, Text, Pressable, Animated, StyleSheet, ScrollView } from 'react-native'
import { useSelector } from 'react-redux'

export const TopTabs = ({
    tabs = [],
    children = [],
    initial = 0,
    rightChildren,
    onChange,
    shouldAnimate = true, // 是否动画，默认true
    ...props
}) => {
    const [activeIndex, setActiveIndex] = useState(initial)
    const theme = useSelector((state) => state.user.theme)
    const [containerLayouts, setContainerLayouts] = useState([])
    const [textLayouts, setTextLayouts] = useState([])
    const underlineLeft = useRef(new Animated.Value(0)).current
    const underlineWidth = useRef(new Animated.Value(0)).current

    const isFirstRender = useRef(true)
    useEffect(() => {
        if (containerLayouts.length === tabs.length && textLayouts.length === tabs.length) {
            const { x: containerX, width: containerWidth } = containerLayouts[activeIndex]
            const { width: textWidth } = textLayouts[activeIndex]
            const underlineX = containerX + (containerWidth - textWidth) / 2

            if (isFirstRender.current) {
                // 只有第一次直接 set
                underlineLeft.setValue(underlineX)
                underlineWidth.setValue(textWidth)
                isFirstRender.current = false
            } else if (shouldAnimate) {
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
    }, [containerLayouts, textLayouts, activeIndex, shouldAnimate, tabs.length])

    return (
        <>
            <View className="flex-row items-center justify-between mx-1">
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.contentContainer}
                    showsHorizontalScrollIndicator={false}
                    horizontal={true}
                >
                    {tabs.map((tab, index) => (
                        <Pressable
                            key={index}
                            className="items-center pb-3 mr-5"
                            onLayout={(e) => {
                                const layout = e.nativeEvent.layout
                                setContainerLayouts((prev) => {
                                    const updated = [...prev]
                                    updated[index] = layout
                                    return updated
                                })
                            }}
                            onPress={() => {
                                setActiveIndex(index)
                                onChange && onChange(index)
                            }}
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

            <View className="flex-1 mt-4">{children[activeIndex]}</View>
        </>
    )
}
const styles = StyleSheet.create({
    contentContainer: {
        paddingBottom: 8,
    },
})

export default TopTabs
