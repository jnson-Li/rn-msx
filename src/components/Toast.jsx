/**
 * 全局 Toast：淡入淡出、可选成功图标。
 *
 * @param {string} [type] - 传 `'success'` 时左侧显示勾选图标；不传则仅文案。
 * @param {string} message
 * @param {boolean} visible
 * @param {function} [onHide]
 * @param {'top'|'center'|'bottom'} [position='top']
 * @param {number} [offset=-20]
 * @param {number} [duration=2000]
 * @param {'light'|'dark'} [theme] - 不传则跟随 Redux `state.user.theme`
 *
 * 展示期间（淡入 + 停留 duration + 淡出）全屏拦截触摸，避免误点下层。
 */

import React, { useEffect, useRef, useState } from 'react'
import { Animated, View, StyleSheet, Dimensions } from 'react-native'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'
import AlignAndroidText from '@/components/AlignAndroidText'

const { width, height } = Dimensions.get('window')

/** 亮色（浅色模式）背景 */
const BG_LIGHT = '#4E4E4E'
/** 暗色模式背景：白 70% 不透明 */
const BG_DARK = '#191919'
const TEXT_COLOR = '#FFFFFF'

function SuccessIcon() {
    const fillColor = useSelector((state) => (state.user.theme === 'light' ? '#B9F736' : '#BCFF2F'))

    return (
        <Svg width={16} height={16} viewBox="0 0 16 16" fill="none">
            <Path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M8 0C12.4183 0 16 3.58172 16 8C16 12.4183 12.4183 16 8 16C3.58172 16 0 12.4183 0 8C0 3.58172 3.58172 0 8 0ZM7.74952 9.35063C7.6742 9.43105 7.54803 9.4354 7.46734 9.36036L4.82717 6.90482C4.74627 6.82957 4.61967 6.83418 4.54446 6.91512L3.45542 8.08696C3.38025 8.16785 3.38486 8.29435 3.46571 8.36955L7.56499 12.1826C7.64568 12.2577 7.77186 12.2533 7.84719 12.1729L13.541 6.09325C13.6165 6.01263 13.6124 5.88606 13.5317 5.81055L12.3637 4.71677C12.2831 4.64128 12.1566 4.64542 12.0811 4.72604L7.74952 9.35063Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default function Toast({
    message,
    visible,
    onHide,
    position = 'top',
    offset = -20,
    duration = 2000,
    theme,
    type,
}) {
    const fadeAnim = useRef(new Animated.Value(0)).current
    const [isAnimating, setIsAnimating] = useState(false)
    const [toastWidth, setToastWidth] = useState(0)
    const reduxTheme = useSelector((state) => state.user.theme)
    const resolvedTheme = theme || reduxTheme || 'dark'
    const backgroundColor = resolvedTheme === 'light' ? BG_LIGHT : BG_DARK
    const showSuccessIcon = type === 'success'

    useEffect(() => {
        if (!visible) return

        setIsAnimating(true)
        fadeAnim.stopAnimation()
        fadeAnim.setValue(0)
        Animated.sequence([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 200,
                useNativeDriver: true,
            }),
            Animated.delay(duration),
            Animated.timing(fadeAnim, {
                toValue: 0,
                duration: 200,
                useNativeDriver: true,
            }),
        ]).start(() => {
            setIsAnimating(false)
            onHide?.()
        })
    }, [visible, duration, fadeAnim, onHide])

    if (!visible && !isAnimating) return null

    const top =
        position === 'top'
            ? height * 0.15 + offset
            : position === 'bottom'
              ? height * 0.75 + offset
              : height / 2 + offset

    return (
        <View style={styles.touchBlockLayer} pointerEvents="auto">
            <Animated.View
                onLayout={(e) => setToastWidth(e.nativeEvent.layout.width)}
                style={[
                    styles.toastContainer,
                    {
                        top,
                        left: width / 2,
                        transform: [{ translateX: -toastWidth / 2 }],
                        opacity: fadeAnim,
                        backgroundColor,
                    },
                ]}
            >
                <View style={styles.contentRow}>
                    {showSuccessIcon ? (
                        <View style={styles.iconSlot}>
                            <SuccessIcon />
                        </View>
                    ) : null}
                    <AlignAndroidText style={styles.toastText}>{message}</AlignAndroidText>
                </View>
            </Animated.View>
        </View>
    )
}

const styles = StyleSheet.create({
    touchBlockLayer: {
        ...StyleSheet.absoluteFillObject,
        zIndex: 99999,
        elevation: 99999,
    },
    toastContainer: {
        position: 'absolute',
        borderRadius: 8,
        padding: 12,
        maxWidth: width * 0.9,
        zIndex: 9999,
    },
    contentRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    iconSlot: {
        width: 16,
        height: 16,
        marginRight: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    toastText: {
        flexShrink: 1,
        fontSize: 14,
        lineHeight: 16,
        top: -1,
        textAlignVertical: 'center',
        color: TEXT_COLOR,
    },
})
