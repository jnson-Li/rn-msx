/**
 * 全局 Toast：淡入淡出、可选成功图标。
 *
 * @param {string} [type] - 传 `'success'` 时左侧显示勾选图标；不传则仅文案。
 * @param {string} message
 * @param {boolean} visible
 * @param {function} [onHide]
 * @param {'top'|'center'|'bottom'} [position='center']
 * @param {number} [offset=-20]
 * @param {number} [duration=2000]
 * @param {'light'|'dark'} [theme] - 不传则跟随 Redux `state.user.theme`
 * @param {boolean} [useModal=true] - 传 `false` 时使用普通 View 浮层，避免抢占输入框焦点。
 *
 * 默认 Modal 展示期间（淡入 + 停留 duration + 淡出）全屏拦截触摸，避免误点下层。
 */

import React, { useEffect, useMemo } from 'react'
import { View, StyleSheet, Dimensions, Modal } from 'react-native'
import Animated, {
    cancelAnimation,
    useAnimatedStyle,
    useSharedValue,
    withDelay,
    withSequence,
    withTiming,
} from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'
import AlignAndroidText from '@/components/AlignAndroidText'
import { setToastModalBlocking } from '@/utils/nativeModalCoordinator'

const { width, height } = Dimensions.get('window')

/** 亮色（浅色模式）背景 */
const BG_LIGHT = '#4E4E4E'
/** 暗色模式背景：白 70% 不透明 */
const BG_DARK = '#191919'
const TEXT_COLOR = '#FFFFFF'

const FADE_MS = 200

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
    position = 'center',
    offset = -20,
    duration = 2000,
    theme,
    type,
    useModal = true,
}) {
    const reduxTheme = useSelector((state) => state.user.theme)
    const resolvedTheme = theme || reduxTheme || 'dark'
    const backgroundColor = resolvedTheme === 'light' ? BG_LIGHT : BG_DARK
    const showSuccessIcon = type === 'success'

    const opacity = useSharedValue(0)

    const animatedStyle = useAnimatedStyle(() => ({
        opacity: opacity.value,
    }))

    const layoutStyle = useMemo(() => {
        if (position === 'top') {
            return {
                justifyContent: 'flex-start',
                paddingTop: height * 0.15 + offset,
            }
        }
        if (position === 'bottom') {
            return {
                justifyContent: 'flex-end',
                paddingBottom: height * 0.25 - offset,
            }
        }
        return { justifyContent: 'center' }
    }, [position, offset])

    useEffect(() => {
        if (!visible) {
            if (useModal) {
                setToastModalBlocking(false)
            }
            cancelAnimation(opacity)
            opacity.value = 0
            return
        }

        opacity.value = 0
        opacity.value = withSequence(
            withTiming(1, { duration: FADE_MS }),
            withDelay(
                duration,
                withTiming(0, { duration: FADE_MS }, (finished) => {
                    if (finished && onHide) {
                        scheduleOnRN(onHide)
                    }
                }),
            ),
        )

        return () => {
            cancelAnimation(opacity)
        }
    }, [visible, duration, onHide, opacity])

    if (!visible) return null

    const content = (
        <View
            style={[styles.touchBlockLayer, layoutStyle]}
            pointerEvents={useModal ? 'auto' : 'none'}
        >
            <Animated.View
                style={[
                    styles.toastContainer,
                    { backgroundColor },
                    position === 'center' ? { marginTop: offset } : null,
                    animatedStyle,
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

    if (!useModal) {
        return content
    }

    return (
        <Modal
            transparent
            visible={visible}
            statusBarTranslucent
            onShow={() => {
                if (useModal) {
                    setToastModalBlocking(true)
                }
            }}
            onDismiss={() => {
                if (useModal) {
                    setToastModalBlocking(false)
                }
            }}
        >
            {content}
        </Modal>
    )
}

const styles = StyleSheet.create({
    touchBlockLayer: {
        ...StyleSheet.absoluteFillObject,
        zIndex: 99999,
        elevation: 99999,
        alignItems: 'center',
    },
    toastContainer: {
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
        // lineHeight: 16,
        color: TEXT_COLOR,
    },
})
