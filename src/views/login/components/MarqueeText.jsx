import React, { useEffect, useRef, useState } from 'react'
import { Animated, View } from 'react-native'
import { HStack } from '@/components/ui'
import WarningLogin from '@/assets/icon/WarningLogin'
import AppText from '@/components/AppText'

const MarqueeText = ({
    text = '未绑定钱包地址的邮箱会生成一个新的托管钱包',
    speed = 15000,
    spacing = 80,
}) => {
    const translateX = useRef(new Animated.Value(0)).current
    const animationRef = useRef(null)

    const [textWidth, setTextWidth] = useState(0)
    const [containerWidth, setContainerWidth] = useState(0)
    const [iconWidth, setIconWidth] = useState(0)
    const [needsMarquee, setNeedsMarquee] = useState(false)

    const textStyle = {
        color: '#55B813',
        fontSize: 14,
        flexShrink: 0,
        includeFontPadding: false,
    }

    // ===== layout =====
    const onTextLayout = (e) => {
        const w = e?.nativeEvent?.layout?.width ?? 0
        if (w > 0 && w !== textWidth) {
            setTextWidth(w)
        }
    }
    const onContainerLayout = (e) => setContainerWidth(e?.nativeEvent?.layout?.width ?? 0)
    const onIconLayout = (e) => setIconWidth(e?.nativeEvent?.layout?.width ?? 0)

    // ===== marquee logic =====
    useEffect(() => {
        if (!textWidth || !containerWidth || !iconWidth) return

        const horizontalPadding = 32
        const availableWidth = containerWidth - iconWidth - horizontalPadding

        const shouldMarquee = textWidth > availableWidth
        setNeedsMarquee(shouldMarquee)

        animationRef.current?.stop()
        translateX.setValue(0)

        if (shouldMarquee) {
            const distance = textWidth + spacing
            animationRef.current = Animated.loop(
                Animated.timing(translateX, {
                    toValue: -distance,
                    duration: speed,
                    useNativeDriver: true,
                }),
            )
            animationRef.current.start()
        }

        return () => animationRef.current?.stop()
    }, [textWidth, containerWidth, iconWidth, spacing, speed])

    return (
        <HStack
            className="items-center gap-2 px-4 mt-6"
            style={{
                borderRadius: 8,
                backgroundColor: 'rgba(185, 247, 54, 0.16)',
                minHeight: 40,
                overflow: 'hidden',
            }}
            onLayout={onContainerLayout}
        >
            <View onLayout={onIconLayout}>
                <WarningLogin />
            </View>

            {/* 1️⃣ 用于测量的“隐藏文本”（只渲染一次） */}
            {textWidth === 0 && (
                <AppText
                    style={[textStyle, { position: 'absolute', opacity: 0 }]}
                    onLayout={onTextLayout}
                    fontFamily="medium"
                >
                    {text}
                </AppText>
            )}

            {/* 2️⃣ 正式显示区域 */}
            <View style={{ flex: 1, overflow: 'hidden' }}>
                {!needsMarquee ? (
                    // ✅ 不滚动：普通单行文本
                    <AppText
                        style={textStyle}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                        fontFamily="medium"
                    >
                        {text}
                    </AppText>
                ) : (
                    // ✅ 滚动：Animated marquee
                    <Animated.View
                        style={{
                            width: textWidth * 2 + spacing,
                            flexDirection: 'row',
                            transform: [{ translateX }],
                        }}
                    >
                        <AppText style={textStyle} fontFamily="medium">
                            {text}
                        </AppText>
                        <AppText style={[textStyle, { marginLeft: spacing }]} fontFamily="medium">
                            {text}
                        </AppText>
                    </Animated.View>
                )}
            </View>
        </HStack>
    )
}

export default MarqueeText
