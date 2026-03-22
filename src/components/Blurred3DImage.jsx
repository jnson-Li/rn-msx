import React, { useEffect, useMemo, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Image } from 'expo-image'

const getInitial = (symbol) => {
    if (!symbol) return '?'
    return String(symbol).trim().charAt(0).toUpperCase() || '?'
}

const getPaletteFromSymbol = (symbol) => {
    const text = String(symbol || 'A')
    let seed = 0

    for (let index = 0; index < text.length; index += 1) {
        seed = text.charCodeAt(index) + ((seed << 5) - seed)
    }

    const hue = Math.abs(seed) % 360

    return {
        shellStart: `hsl(${hue} 34% 28%)`,
        shellEnd: `hsl(${(hue + 20) % 360} 30% 16%)`,
        coreStart: `hsl(${hue} 48% 46%)`,
        coreEnd: `hsl(${(hue + 14) % 360} 42% 30%)`,
        glow: `hsla(${hue} 60% 42% / 0.24)`,
        text: '#F6F7FB',
    }
}

const Blurred3DBadge = ({ src, symbol, containerSize = 46, size = 30 }) => {
    const [imageError, setImageError] = useState(false)
    const [imageLoaded, setImageLoaded] = useState(false)

    useEffect(() => {
        setImageError(false)
        setImageLoaded(false)
    }, [src])

    const initial = getInitial(symbol)
    const palette = useMemo(() => getPaletteFromSymbol(symbol), [symbol])
    const hasValidSrc = Boolean(src) && !imageError

    const coreSize = size
    const shellSize = Math.max(size + 3, size)
    const shadowWidth = Math.max(size * 0.58, 10)
    const shadowHeight = Math.max(size * 0.72, 11)
    const imageInset = Math.max(Math.round(size * 0.08), 2)

    const handleImageError = () => {
        setImageError(true)
    }

    const handleImageLoad = () => {
        setImageLoaded(true)
    }

    const styles = useMemo(
        () =>
            StyleSheet.create({
                container: {
                    width: containerSize,
                    height: containerSize,
                    alignItems: 'center',
                    justifyContent: 'center',
                },
                shadowTail: {
                    position: 'absolute',
                    width: shadowWidth,
                    height: shadowHeight,
                    borderRadius: shadowHeight,
                    backgroundColor: 'rgba(0, 0, 0, 0.22)',
                    transform: [{ translateX: shellSize * 0.15 }, { translateY: shellSize * 0.06 }],
                    shadowColor: '#000',
                    shadowOffset: { width: 3, height: 4 },
                    shadowOpacity: 0.12,
                    shadowRadius: 6,
                    elevation: 2,
                },
                glow: {
                    position: 'absolute',
                    width: shellSize * 0.9,
                    height: shellSize * 0.9,
                    borderRadius: shellSize,
                    backgroundColor: palette.glow,
                    opacity: hasValidSrc ? 0.18 : 0.28,
                    transform: [{ translateY: shellSize * 0.04 }],
                },
                shell: {
                    width: shellSize,
                    height: shellSize,
                    borderRadius: shellSize,
                    alignItems: 'center',
                    justifyContent: 'center',
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.1,
                    shadowRadius: 8,
                    elevation: 3,
                },
                core: {
                    width: coreSize,
                    height: coreSize,
                    borderRadius: coreSize,
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: 'rgba(255,255,255,0.14)',
                },
                imagePlate: {
                    width: coreSize - imageInset * 2,
                    height: coreSize - imageInset * 2,
                    borderRadius: coreSize,
                    backgroundColor: 'rgba(255,255,255,0.94)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                },
                image: {
                    width: '90%',
                    height: '90%',
                },
                fallbackText: {
                    color: palette.text,
                    fontSize: Math.max(Math.floor(coreSize * 0.42), 10),
                    fontWeight: '800',
                    letterSpacing: 0.4,
                },
                gloss: {
                    position: 'absolute',
                    top: coreSize * 0.08,
                    left: coreSize * 0.16,
                    width: coreSize * 0.34,
                    height: coreSize * 0.22,
                    borderRadius: 999,
                    backgroundColor: 'rgba(255,255,255,0.1)',
                    transform: [{ rotate: '-18deg' }],
                },
            }),
        [
            containerSize,
            coreSize,
            hasValidSrc,
            imageInset,
            palette.glow,
            palette.text,
            shadowHeight,
            shadowWidth,
            shellSize,
        ],
    )

    return (
        <View style={styles.container}>
            <View style={styles.shadowTail} />
            <View style={styles.glow} />

            <LinearGradient
                colors={[palette.shellStart, palette.shellEnd]}
                start={{ x: 0.2, y: 0.1 }}
                end={{ x: 0.85, y: 0.95 }}
                style={styles.shell}
            >
                <LinearGradient
                    colors={
                        hasValidSrc
                            ? ['rgba(255,255,255,0.18)', 'rgba(255,255,255,0.04)']
                            : [palette.coreStart, palette.coreEnd]
                    }
                    start={{ x: 0.2, y: 0.1 }}
                    end={{ x: 0.85, y: 0.95 }}
                    style={styles.core}
                >
                    {hasValidSrc ? (
                        <View style={styles.imagePlate}>
                            <Image
                                source={{ uri: src }}
                                style={styles.image}
                                contentFit="contain"
                                transition={120}
                                onError={handleImageError}
                                onLoad={handleImageLoad}
                            />
                        </View>
                    ) : (
                        <Text style={styles.fallbackText}>{initial}</Text>
                    )}

                    {(hasValidSrc || imageLoaded || !src) && <View style={styles.gloss} />}
                </LinearGradient>
            </LinearGradient>
        </View>
    )
}

export default Blurred3DBadge
