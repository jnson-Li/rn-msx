import { View, Text, Pressable, Animated } from 'react-native'
import { useState, useRef, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'

export const TopTabs = ({ tabs = [], children = [], rightChildren, onChange, ...props }) => {
    const [activeIndex, setActiveIndex] = useState(0)
    const theme = useSelector((state) => state.user.theme)
    const [containerLayouts, setContainerLayouts] = useState([])
    const [textLayouts, setTextLayouts] = useState([])
    const underlineLeft = useRef(new Animated.Value(0)).current
    const underlineWidth = useRef(new Animated.Value(0)).current
    // console.log(theme)

    useEffect(() => {
        if (containerLayouts.length === tabs.length && textLayouts.length === tabs.length) {
            const { x: containerX, width: containerWidth } = containerLayouts[activeIndex]
            const { width: textWidth } = textLayouts[activeIndex]

            const underlineX = containerX + (containerWidth - textWidth) / 2

            Animated.parallel([
                Animated.spring(underlineLeft, {
                    toValue: underlineX,
                    useNativeDriver: false,
                }),
                Animated.spring(underlineWidth, {
                    toValue: textWidth,
                    useNativeDriver: false,
                }),
            ]).start()
        }
    }, [activeIndex, containerLayouts, textLayouts])

    return (
        <>
            <View className="flex-row items-center justify-between">
                <View className={`relative flex-row items-center ${props.className}`}>
                    {tabs.map((tab, index) => (
                        <Pressable
                            key={index}
                            className="items-center pb-3 mr-5 bg-red"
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
                                className={`${props.topTabsText || 'text-[18px]'} ${
                                    activeIndex === index
                                        ? 'font-bold text-[--color-text]'
                                        : 'text-[--color-text-subtle]'
                                }`}
                            >
                                {tab}
                            </Text>
                        </Pressable>
                    ))}

                    {containerLayouts.length === tabs.length &&
                        textLayouts.length === tabs.length && (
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
                        )}
                </View>
                {rightChildren && <>{rightChildren}</>}
            </View>

            <View className="flex-1 mt-4">{children[activeIndex]}</View>
        </>
    )
}

{
    // 用法：
    /* <TopTabs tabs={['1', '2', '3']} onChange={(index) => console.log('切换到：', index)}>
    <Text>1</Text>
    <Text>2</Text>
    <Text>3</Text>
</TopTabs> */
}
export default TopTabs
