import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
    Animated,
    Easing,
    StyleSheet,
    View,
    type LayoutChangeEvent,
    type LayoutRectangle,
} from 'react-native'
import MaskedView from '@react-native-masked-view/masked-view'
import { LinearGradient } from 'expo-linear-gradient'
import { useSelector } from 'react-redux'
import { scale, verticalScale } from '@/utils/size-matters'

interface Props {
    rows?: number
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: scale(4),
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: verticalScale(20),
    },
    avatar: {
        width: scale(28),
        height: scale(28),
        borderRadius: scale(14),
        marginRight: scale(12),
    },
    title: {
        flex: 1,
        width: scale(90),
        height: verticalScale(18),
        borderRadius: scale(4),
        marginRight: scale(20),
    },
    price: {
        width: scale(90),
        height: verticalScale(22),
        borderRadius: scale(4),
        marginRight: scale(12),
    },
    badge: {
        width: scale(72),
        height: verticalScale(28),
        borderRadius: scale(8),
    },
    hiddenMeasure: {
        opacity: 0,
    },
    maskedContainer: {
        overflow: 'hidden',
    },
    fill: {
        ...StyleSheet.absoluteFillObject,
    },
})

export default function MarketSkeletonList({ rows = 7 }: Props) {
    const theme = useSelector((state: any) => state.user.theme)
    const shimmerTranslateX = useRef(new Animated.Value(0)).current
    const [layout, setLayout] = useState<LayoutRectangle | null>(null)

    const backgroundColor = theme === 'light' ? '#d9d9d9' : '#555555'
    const highlightColor = theme === 'light' ? '#ffffff' : '#666666'

    useEffect(() => {
        if (!layout?.width) return

        shimmerTranslateX.setValue(-layout.width)

        const animation = Animated.loop(
            Animated.timing(shimmerTranslateX, {
                toValue: layout.width,
                duration: 1000,
                easing: Easing.linear,
                useNativeDriver: true,
            }),
        )

        animation.start()

        return () => {
            animation.stop()
        }
    }, [layout?.width, shimmerTranslateX])

    const handleLayout = ({ nativeEvent }: LayoutChangeEvent) => {
        const nextLayout = nativeEvent.layout

        setLayout((prev) => {
            if (
                prev &&
                prev.width === nextLayout.width &&
                prev.height === nextLayout.height &&
                prev.x === nextLayout.x &&
                prev.y === nextLayout.y
            ) {
                return prev
            }

            return nextLayout
        })
    }

    const maskContent = useMemo(
        () => (
            <View style={styles.container}>
                {Array.from({ length: rows }).map((_, idx) => (
                    <View key={idx} style={styles.row}>
                        <View style={[styles.avatar, { backgroundColor }]} />
                        <View style={[styles.title, { backgroundColor }]} />
                        <View style={[styles.price, { backgroundColor }]} />
                        <View style={[styles.badge, { backgroundColor }]} />
                    </View>
                ))}
            </View>
        ),
        [backgroundColor, rows],
    )

    if (!layout) {
        return (
            <View style={styles.hiddenMeasure} onLayout={handleLayout} pointerEvents="none">
                {maskContent}
            </View>
        )
    }

    return (
        <MaskedView
            maskElement={maskContent}
            style={[styles.maskedContainer, { width: layout.width, height: layout.height }]}
        >
            <View style={[styles.fill, { backgroundColor }]} />

            <Animated.View
                style={[
                    styles.fill,
                    {
                        transform: [{ translateX: shimmerTranslateX }],
                    },
                ]}
            >
                <MaskedView
                    maskElement={
                        <LinearGradient
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            colors={['transparent', 'black', 'transparent']}
                            style={styles.fill}
                        />
                    }
                    style={styles.fill}
                >
                    <View style={[styles.fill, { backgroundColor: highlightColor }]} />
                </MaskedView>
            </Animated.View>
        </MaskedView>
    )
}
