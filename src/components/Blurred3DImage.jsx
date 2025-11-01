import React, { useState, useEffect } from 'react'
import { Image, View, StyleSheet } from 'react-native'

const Blurred3DBadge = ({
    src,
    symbol,
    containerSize = 46,
    size = 30,
    depth = 4,
    rotateX = 40,
    rotateY = -20,
}) => {
    const [imageError, setImageError] = useState(false)
    const [imageLoaded, setImageLoaded] = useState(false)

    // 当src变化时，重置状态
    useEffect(() => {
        setImageError(false)
        setImageLoaded(false)
    }, [src])

    // 生成备用图片URL
    const getFallbackSrc = () => {
        const initial = symbol?.charAt(0)?.toUpperCase() || 'A'
        return `https://api.dicebear.com/9.x/initials/svg?radius=0&seed=${initial}&backgroundColor=000000`
    }

    // 决定使用哪个图片源
    const imageSrc = imageError ? getFallbackSrc() : src

    const handleImageError = () => {
        setImageError(true)
    }

    const handleImageLoad = () => {
        setImageLoaded(true)
    }

    const styles = StyleSheet.create({
        container: {
            width: containerSize,
            height: containerSize,
            borderRadius: containerSize,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
        },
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
            // 添加透视效果，增强3D感
            transform: [
                { perspective: 1000 }, // 透视距离，数值越小透视效果越强
                { rotateX: `${rotateX}deg` }, // X轴旋转
                { rotateY: `${rotateY}deg` }, // Y轴旋转
            ],
        },
        backLayer: {
            position: 'absolute',
            width: size,
            height: size,
            borderRadius: 8,
            opacity: 0.6,
        },
        sideLayer: {
            position: 'absolute',
            width: size,
            height: size,
            borderRadius: 20,
            opacity: 0.08,
        },
        frontLayer: {
            width: size,
            height: size,
            borderRadius: 8,
            shadowColor: 'var(--color-icon-weak)',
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
            borderRadius: 8,
            backgroundColor: 'rgba(255,255,255,0.15)', // 使用纯色替代渐变
        },
        hiddenImage: {
            width: 0,
            height: 0,
            opacity: 0,
        },
    })

    return (
        <View className="border border-[--color-border-header2] " style={styles.container}>
            {/* 背景模糊层 */}
            <Image
                source={{ uri: imageSrc }}
                style={styles.blurBackground}
                blurRadius={8}
                resizeMode="cover"
            />

            {/* 主体立体部分 - 应用旋转 */}
            <View style={styles.mainContainer}>
                {/* 正面层 */}
                <View style={styles.frontLayer}>
                    <Image
                        source={{ uri: imageSrc }}
                        style={styles.frontImage}
                        resizeMode="cover"
                        onError={handleImageError}
                        onLoad={handleImageLoad}
                        fadeDuration={0}
                    />

                    {/* 光泽层 */}
                    <View style={styles.glossOverlay} />
                </View>
            </View>

            {/* 隐藏的图片用于加载检测 */}
            <Image
                source={{ uri: src }}
                style={styles.hiddenImage}
                onError={handleImageError}
                onLoad={handleImageLoad}
            />
        </View>
    )
}

export default Blurred3DBadge
