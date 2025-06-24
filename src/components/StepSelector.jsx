import { View, Text, Pressable, Animated, Dimensions } from 'react-native'
import { useRef, useState } from 'react'

export const StepSelector = ({ steps = ['1%', '25%', '50%', '75%', '100%'], onChange }) => {
    const [activeIndex, setActiveIndex] = useState(0)
    const progress = useRef(new Animated.Value(0)).current

    const screenWidth = Dimensions.get('window').width
    const paddingHorizontal = 16 // 两侧padding
    const circleSize = 12 // 圆圈直径
    const totalWidth = screenWidth - paddingHorizontal * 2 - circleSize // 节点中心总宽度
    const stepSpacing = totalWidth / (steps.length - 1)

    const handlePress = (index) => {
        setActiveIndex(index)
        Animated.timing(progress, {
            toValue: index,
            duration: 200,
            useNativeDriver: false,
        }).start()

        onChange?.(index)
    }

    return (
        <View className="px-4 mt-4">
            <View className="relative items-center justify-center h-20">
                {/* 背景线：节点中心到中心 */}
                <View
                    className="absolute h-[2px] bg-[--sys-white]"
                    style={{
                        left: circleSize / 2,
                        right: circleSize / 2 + 1,
                        top: 20,
                    }}
                />

                {/* 高亮进度线 */}
                <Animated.View
                    style={{
                        top: 20,
                        left: circleSize / 2,
                        width: progress.interpolate({
                            inputRange: [0, steps.length - 1],
                            outputRange: [0, totalWidth - 3 * circleSize],
                        }),
                    }}
                    className="absolute h-[2px] bg-[--color-text]"
                />

                {/* 圆圈 + 文本 */}
                <View
                    className="absolute left-0 right-0 flex-row items-center justify-between"
                    style={{ top: 20 }}
                >
                    {steps.map((step, index) => (
                        <Pressable
                            key={index}
                            className="items-center"
                            onPress={() => handlePress(index)}
                        >
                            <View
                                className={`rounded-full bg-[--bg-color] ${
                                    activeIndex === index
                                        ? 'border-2 border-[--color-text] font-[500]'
                                        : 'border border-[--color-text-subtle-weak]'
                                }`}
                                style={{
                                    width: circleSize,
                                    height: circleSize,
                                    marginTop: -circleSize / 2,
                                }}
                            />
                            <Text
                                className={`text-xs mt-3 ${
                                    activeIndex === index
                                        ? 'text-[--color-text]'
                                        : 'text-[--color-text-subtle-weak]'
                                }`}
                            >
                                {step}
                            </Text>
                        </Pressable>
                    ))}
                </View>
            </View>
        </View>
    )
}

export default StepSelector
