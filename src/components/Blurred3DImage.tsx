import React, { memo, useEffect, useMemo, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import type { ImageSourcePropType, TextStyle, ViewStyle } from 'react-native'
import { Image } from 'expo-image'
import { useSelector } from 'react-redux'
import { jsTheme } from '@/theme/jstheme'

type Blurred3DBadgeProps = {
    /** 远程图用 http(s) URL 字符串；本地打包图用 `import x from '...png'`（Metro 为 number） */
    src?: string | number | null
    symbol?: string
    product?: number | string | null
    containerSize?: number
    size?: number
    depth?: number
    rotateX?: number
    rotateY?: number
}

const styles = StyleSheet.create({
    blurBackground: {
        position: 'absolute',
        top: -10,
        left: -10,
        right: -10,
        bottom: -10,
        opacity: 0.5,
    },
    mainContainer: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    frontLayer: {
        shadowOffset: { width: 2, height: 5 },
        shadowOpacity: 0.8,
        shadowRadius: 5,
        elevation: 5,
        overflow: 'hidden',
    },
    frontImage: {
        width: '100%',
        height: '100%',
    },
    glossOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(255,255,255,0.15)',
    },
    fallbackContainer: {
        borderWidth: 1,
    },
    fallbackText: {
        fontWeight: '700',
    },
})

const Blurred3DBadge = memo(function Blurred3DBadge({
    src,
    symbol,
    product,
    containerSize = 46,
    size = 30,
    depth = 4,
    rotateX = 40,
    rotateY = -20,
}: Blurred3DBadgeProps) {
    const [imageError, setImageError] = useState(false)

    useEffect(() => {
        setImageError(false)
    }, [src])

    useEffect(() => {
        if (typeof src !== 'string' || !src) return

        Image.prefetch(src, 'memory-disk').catch(() => {})
    }, [src])
    const { theme } = useSelector((state: any) => state.user)
    const palette = useMemo(() => jsTheme[theme === 'dark' ? 'dark' : 'light'], [theme])

    const fallbackText = useMemo(() => symbol?.charAt(0)?.toUpperCase() || 'A', [symbol])
    const imageSrc = imageError ? null : (src ?? null)
    const isCryptoProduct = Number(product) === 3
    const shouldRenderFallbackText = imageSrc == null || imageSrc === ''

    const expoImageSource = useMemo((): ImageSourcePropType | null => {
        if (imageSrc == null || imageSrc === '') return null
        return typeof imageSrc === 'number' ? imageSrc : { uri: imageSrc }
    }, [imageSrc])

    const containerStyle = useMemo(
        (): ViewStyle => ({
            width: containerSize,
            height: containerSize,
            borderRadius: containerSize,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: palette.colorBorderHeader2,
            backgroundColor: theme === 'dark' ? '#1C1C1E' : palette.colorBackgroundPrimary50,
        }),
        [containerSize, palette.colorBackgroundPrimary50, palette.colorBorderHeader2, theme],
    )

    const fallbackTextStyle = useMemo(
        (): TextStyle => ({
            ...styles.fallbackText,
            fontSize: Math.max(12, Math.round(containerSize * 0.42)),
            color: palette.colorText,
        }),
        [containerSize, palette.colorText],
    )

    const mainContainerStyle = useMemo(
        () => [
            styles.mainContainer,
            {
                transform: [
                    { perspective: 1000 },
                    { translateY: -depth / 2 },
                    { rotateX: `${rotateX}deg` },
                    { rotateY: `${rotateY}deg` },
                ],
            },
        ],
        [depth, rotateX, rotateY],
    )

    const frontLayerStyle = useMemo(
        () => [
            styles.frontLayer,
            {
                width: size,
                height: size,
                borderRadius: 8,
                shadowColor: palette.colorIconWeak,
                backgroundColor: palette.colorBackgroundPrimary50,
            },
        ],
        [palette.colorBackgroundPrimary50, palette.colorIconWeak, size],
    )

    const glossOverlayStyle = useMemo(
        () => [
            styles.glossOverlay,
            {
                borderRadius: 8,
                backgroundColor:
                    theme === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.28)',
            },
        ],
        [theme],
    )

    if (shouldRenderFallbackText) {
        return (
            <View style={[styles.fallbackContainer, containerStyle]}>
                <Text style={fallbackTextStyle}>{fallbackText}</Text>
            </View>
        )
    }

    if (isCryptoProduct) {
        return (
            <View style={containerStyle}>
                <Image
                    source={expoImageSource!}
                    style={styles.frontImage}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                    onError={() => setImageError(true)}
                />
            </View>
        )
    }

    return (
        <View style={containerStyle}>
            <Image
                source={expoImageSource!}
                style={[
                    styles.blurBackground,
                    {
                        opacity: theme === 'dark' ? 0.42 : 0.28,
                    },
                ]}
                blurRadius={8}
                contentFit="cover"
                cachePolicy="memory-disk"
            />

            <View style={mainContainerStyle}>
                <View style={frontLayerStyle}>
                    <Image
                        source={expoImageSource!}
                        style={styles.frontImage}
                        contentFit="cover"
                        cachePolicy="memory-disk"
                        onError={() => setImageError(true)}
                    />

                    <View style={glossOverlayStyle} />
                </View>
            </View>
        </View>
    )
})

export default Blurred3DBadge
