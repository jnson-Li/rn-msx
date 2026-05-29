import React, { memo, useEffect, useMemo, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import type { ImageSourcePropType, TextStyle, ViewStyle } from 'react-native'
import { Image } from 'expo-image'
import { useSelector } from 'react-redux'
import { jsTheme } from '@/theme/jstheme'

type Blurred3DBadgeProps = {
    /** 远程图用 URL 字符串；本地图用 Metro number；也支持按主题区分的 { light, dark }。 */
    src?:
        | string
        | number
        | null
        | {
              light?: string | number | null
              dark?: string | number | null
          }
    symbol?: string
    product?: number | string | null
    containerSize?: number
    size?: number
    depth?: number
    rotateX?: number
    rotateY?: number
    bgRadius?: number
    forceDark?: boolean
    showFallbackBackground?: boolean
    circular?: boolean
}

const styles = StyleSheet.create({
    image: {
        overflow: 'hidden',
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

const resolveStockIconSrc = (src: Blurred3DBadgeProps['src'], effectiveTheme: 'light' | 'dark') => {
    if (src && typeof src === 'object') {
        const themedSrc =
            effectiveTheme === 'dark'
                ? (src.dark ?? src.light ?? null)
                : (src.light ?? src.dark ?? null)

        return normalizeStockIconSrc(themedSrc)
    }

    return normalizeStockIconSrc(src)
}

const Blurred3DBadge = memo(function Blurred3DBadge({
    src,
    symbol,
    product,
    containerSize = 46,
    size = 30,
    bgRadius = 8,
    forceDark = false,
    showFallbackBackground = false,
    circular = false,
}: Blurred3DBadgeProps) {
    const [imageError, setImageError] = useState(false)
    const [imageLoaded, setImageLoaded] = useState(false)
    const { theme } = useSelector((state: any) => state.user)
    const effectiveTheme = forceDark ? 'dark' : theme === 'dark' ? 'dark' : 'light'
    const normalizedSrc = useMemo(
        () => resolveStockIconSrc(src, effectiveTheme),
        [effectiveTheme, src],
    )

    useEffect(() => {
        setImageError(false)
        setImageLoaded(false)
    }, [normalizedSrc])

    useEffect(() => {
        if (typeof normalizedSrc !== 'string' || !normalizedSrc) return

        Image.prefetch(normalizedSrc, 'memory-disk').catch(() => {})
    }, [normalizedSrc])
    const palette = useMemo(
        () => jsTheme[effectiveTheme === 'dark' ? 'dark' : 'light'],
        [effectiveTheme],
    )

    const fallbackText = useMemo(() => symbol?.charAt(0)?.toUpperCase() || 'A', [symbol])
    const imageSrc = imageError ? null : (normalizedSrc ?? null)
    const isCryptoProduct = Number(product) === 3

    const expoImageSource = useMemo((): ImageSourcePropType | null => {
        if (imageSrc == null || imageSrc === '') return null
        return typeof imageSrc === 'number' ? imageSrc : { uri: imageSrc }
    }, [imageSrc])
    const shouldRenderFallbackText = expoImageSource == null || !imageLoaded

    const containerStyle = useMemo(
        (): ViewStyle => ({
            width: containerSize,
            height: containerSize,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: circular ? containerSize / 2 : bgRadius,
            backgroundColor: showFallbackBackground
                ? palette.colorBackgroundPrimary100
                : 'transparent',
            overflow: 'hidden',
        }),
        [
            bgRadius,
            circular,
            containerSize,
            palette.colorBackgroundPrimary100,
            showFallbackBackground,
        ],
    )

    const fallbackContainerStyle = useMemo(
        (): ViewStyle => ({
            ...containerStyle,
            backgroundColor: palette.colorBackgroundPrimary100,
        }),
        [containerSize, containerStyle, palette.colorBackgroundPrimary100],
    )

    const fallbackTextStyle = useMemo(
        (): TextStyle => ({
            ...styles.fallbackText,
            fontSize: Math.max(12, Math.round(containerSize * 0.42)),
            color: palette.colorText,
        }),
        [containerSize, palette.colorText],
    )

    const imageStyle = useMemo(
        () => [
            styles.image,
            {
                width: size,
                height: size,
                borderRadius: circular || isCryptoProduct ? size / 2 : bgRadius,
            },
        ],
        [bgRadius, circular, isCryptoProduct, size],
    )

    return (
        <View style={shouldRenderFallbackText ? fallbackContainerStyle : containerStyle}>
            {shouldRenderFallbackText ? (
                <Text style={fallbackTextStyle}>{fallbackText}</Text>
            ) : null}
            {expoImageSource ? (
                <Image
                    source={expoImageSource}
                    style={[
                        imageStyle,
                        shouldRenderFallbackText ? { position: 'absolute', opacity: 0 } : null,
                    ]}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                    onLoad={() => setImageLoaded(true)}
                    onError={() => {
                        setImageLoaded(false)
                        setImageError(true)
                    }}
                />
            ) : null}
        </View>
    )
})

export default Blurred3DBadge
