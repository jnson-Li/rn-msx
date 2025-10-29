import React, { useEffect, useRef } from 'react'
import { HStack } from '@/components/ui'
import { Animated, View, Text, Platform } from 'react-native'
import WarningLogin from '@/assets/icon/WarningLogin'
import AlignAndroidText from '@/components/AlignAndroidText'

const MarqueeText = ({
    text = '未绑定钱包地址的邮箱会生成一个新的托管钱包',
    speed = 15000,
    spacing = 80,
}) => {
    const translateX = useRef(new Animated.Value(0)).current
    const [textWidth, setTextWidth] = React.useState(0)
    const [containerWidth, setContainerWidth] = React.useState(0)
    const [iconWidth, setIconWidth] = React.useState(0)
    const animationRef = useRef(null)
    const contentWidth = textWidth * 2 + spacing
    useEffect(() => {
        if (textWidth === 0 || containerWidth === 0 || iconWidth === 0) return

        const availableWidth = containerWidth - iconWidth - 100
        const needsMarquee = textWidth > availableWidth

        console.log('Marquee Debug:', {
            textWidth,
            containerWidth,
            iconWidth,
            availableWidth,
            needsMarquee,
        })

        if (needsMarquee) {
            if (animationRef.current) {
                animationRef.current.stop()
            }

            const scrollDistance = textWidth + spacing

            // 重置动画值
            translateX.setValue(0) // 从右侧开始进入

            animationRef.current = Animated.loop(
                Animated.timing(translateX, {
                    toValue: -scrollDistance,
                    duration: speed,
                    useNativeDriver: true,
                    easing: undefined, // optional: 默认即可
                }),
            )

            animationRef.current.start()
        } else {
            translateX.setValue(0)
            animationRef.current?.stop()
        }
        return () => {
            animationRef.current?.stop()
        }
    }, [textWidth, containerWidth, text, speed, spacing])

    const handleTextLayout = (event) => {
        const { width } = event.nativeEvent.layout
        setTextWidth(width)
    }

    const handleContainerLayout = (event) => {
        const { width } = event.nativeEvent.layout
        setContainerWidth(width)
    }

    const handleIconLayout = (event) => {
        const { width } = event.nativeEvent.layout
        setIconWidth(width)
    }

    return (
        <HStack
            className="items-center gap-2 px-4 mt-6"
            style={{
                borderRadius: 8,
                backgroundColor: 'rgba(185, 247, 54, 0.16)',
                overflow: 'hidden',
                minHeight: 40,
            }}
            onLayout={handleContainerLayout}
        >
            <View onLayout={handleIconLayout}>
                <WarningLogin />
            </View>

            <View
                style={{
                    overflow: 'hidden',
                }}
            >
                <Animated.View
                    style={{
                        width: contentWidth,
                        transform: [{ translateX }],
                        flexDirection: 'row',
                        flexWrap: 'nowrap',
                        alignItems: 'center',
                    }}
                >
                    <Text
                        style={{
                            color: '#55B813',
                            fontSize: 14,
                            fontWeight: '500',
                            flexShrink: 0,
                            fontFamily: Platform.OS == 'android' ? 'androidFont' : '',
                            includeFontPadding: false,
                        }}
                        onLayout={handleTextLayout}
                    >
                        {text}
                    </Text>

                    <Text
                        style={{
                            color: '#55B813',
                            fontSize: 14,
                            fontWeight: '500',
                            marginLeft: spacing,
                            flexShrink: 0,
                            fontFamily: Platform.OS == 'android' ? 'androidFont' : '',
                            includeFontPadding: false,
                        }}
                    >
                        {text}
                    </Text>
                </Animated.View>
            </View>
        </HStack>
    )
}

export default MarqueeText
