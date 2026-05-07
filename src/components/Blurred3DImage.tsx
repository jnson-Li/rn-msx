import React, { memo, useEffect, useMemo, useState } from 'react'
import { Platform, StyleSheet, Text, View } from 'react-native'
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
    bgRadius?: number
    forceDark?: boolean
}

const styles = StyleSheet.create({
    mainContainer: {
        position: 'relative',
        alignItems: 'center',
        justifyContent: 'center',
    },
    backLayer: {
        position: 'absolute',
    },
    frontLayer: {
        shadowOffset: { width: 2, height: 5 },
        shadowOpacity: 0.8,
        shadowRadius: 5,
        elevation: 5,
        overflow: 'hidden',
    },
    bottomShadow: {
        position: 'absolute',
        alignSelf: 'center',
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
    },
    fallbackContainer: {
        // borderWidth: 1,
    },
    fallbackText: {
        fontWeight: '700',
    },
})

const STOCK_ICON_REPLACE_DOMAINS = ['https://test.test9529.xyz', 'https://mystonks.org']
const STOCK_ICON_REPLACE_DOMAIN_TO = 'https://app1.fluxarazenqiopulseva.mobi'

const normalizeStockIconSrc = (src?: string | number | null) => {
    if (typeof src !== 'string') {
        return src
    }

    const matchedDomain = STOCK_ICON_REPLACE_DOMAINS.find((domain) => src.startsWith(domain))

    return matchedDomain ? `${STOCK_ICON_REPLACE_DOMAIN_TO}${src.slice(matchedDomain.length)}` : src
}

const Blurred3DBadge = memo(function Blurred3DBadge({
    src,
    symbol,
    product,
    containerSize = 46,
    size = 30,
    depth = 4,
    rotateX = 20,
    rotateY = -20,
    bgRadius = 8,
    forceDark = false,
}: Blurred3DBadgeProps) {
    const [imageError, setImageError] = useState(false)
    const normalizedSrc = useMemo(() => normalizeStockIconSrc(src), [src])

    useEffect(() => {
        setImageError(false)
    }, [normalizedSrc])

    useEffect(() => {
        if (typeof normalizedSrc !== 'string' || !normalizedSrc) return

        Image.prefetch(normalizedSrc, 'memory-disk').catch(() => {})
    }, [normalizedSrc])
    const { theme } = useSelector((state: any) => state.user)
    const effectiveTheme = forceDark ? 'dark' : theme
    const isIos = Platform.OS === 'ios'
    const palette = useMemo(
        () => jsTheme[effectiveTheme === 'dark' ? 'dark' : 'light'],
        [effectiveTheme],
    )

    const fallbackText = useMemo(() => symbol?.charAt(0)?.toUpperCase() || 'A', [symbol])
    const imageSrc = imageError ? null : (normalizedSrc ?? null)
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
            overflow: 'visible',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'transparent',
        }),
        [containerSize],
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
                width: size + depth * 2,
                height: size + depth * 2,
            },
            !shouldRenderFallbackText
                ? isIos
                    ? {
                          transform: [{ translateY: -depth / 3 }],
                      }
                    : {
                          transform: [
                              { perspective: 1000 },
                              { translateY: -depth / 2 },
                              { rotateX: `${rotateX}deg` },
                              { rotateY: `${rotateY}deg` },
                              { rotateZ: '0deg' },
                          ],
                      }
                : null,
        ],
        [depth, isIos, rotateX, rotateY, shouldRenderFallbackText, size],
    )

    const backLayerStyle = useMemo(
        () => [
            styles.backLayer,
            {
                width: size,
                height: size,
                borderRadius: 8,
                backgroundColor:
                    effectiveTheme === 'dark'
                        ? 'rgba(255, 255, 255, 0.1)'
                        : 'rgba(18, 18, 18, 0.08)',
                borderWidth: 1,
                borderColor:
                    effectiveTheme === 'dark'
                        ? 'rgba(255, 255, 255, 0.04)'
                        : 'rgba(18, 18, 18, 0.04)',
                zIndex: 1,
                transform: [{ translateX: depth * 0.6 }, { translateY: depth }],
            },
        ],
        [depth, effectiveTheme, size],
    )

    const frontLayerStyle = useMemo(
        () => [
            styles.frontLayer,
            {
                width: size,
                height: size,
                borderRadius: bgRadius,
                backgroundColor: palette.colorBackgroundPrimary50,
                zIndex: 2,
                // borderWidth: 1,
                // borderColor:
                //     theme === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.75)',
                // shadowColor: '#000000',
                // shadowOffset: { width: 0, height: 10 },
                // shadowOpacity: theme === 'dark' ? 0.35 : 0.18,
                // shadowRadius: 12,
                // elevation: 10,
            },
        ],
        [palette.colorBackgroundPrimary50, size, bgRadius],
    )

    const bottomShadowStyle = useMemo(
        () => [
            styles.bottomShadow,
            {
                bottom: Math.max(0, Math.round((containerSize - size) / 2) - depth),
                width: Math.max(size * 0.9, size + depth * 1.6),
                height: Math.max(8, Math.round(size * 0.28)),
                borderRadius: 999,
                backgroundColor:
                    effectiveTheme === 'dark' ? 'rgba(0, 0, 0, 0.42)' : 'rgba(0, 0, 0, 0.16)',
                transform: [{ scaleX: 0.82 }, { translateY: depth + 2 }],
                shadowColor: '#000000',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: effectiveTheme === 'dark' ? 0.22 : 0.1,
                shadowRadius: 12,
                elevation: 6,
            },
        ],
        [containerSize, depth, effectiveTheme, size],
    )

    const glossOverlayStyle = useMemo(
        () => [
            styles.glossOverlay,
            {
                borderRadius: 8,
                backgroundColor:
                    effectiveTheme === 'dark'
                        ? 'rgba(255, 255, 255, 0.04)'
                        : 'rgba(255, 255, 255, 0.08)',
                borderTopWidth: 1,
                borderTopColor:
                    effectiveTheme === 'dark'
                        ? 'rgba(255, 255, 255, 0.12)'
                        : 'rgba(255, 255, 255, 0.55)',
            },
        ],
        [effectiveTheme],
    )

    if (shouldRenderFallbackText) {
        return (
            <View style={[containerStyle, styles.fallbackContainer]}>
                <Text style={fallbackTextStyle}>{fallbackText}</Text>
            </View>
        )
    }

    if (isCryptoProduct) {
        return (
            <View style={[containerStyle]}>
                <Image
                    source={expoImageSource!}
                    style={[styles.frontImage, { borderRadius: containerSize / 2 }]}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                    onError={() => setImageError(true)}
                />
            </View>
        )
    }

    return (
        <View style={containerStyle}>
            {/* <View pointerEvents="none" style={bottomShadowStyle} /> */}
            <View style={mainContainerStyle}>
                <View pointerEvents="none" style={backLayerStyle} />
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
