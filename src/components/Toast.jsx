/**
 * Toast 通知组件
 *
 * 功能描述：
 * 这是一个可复用的Toast通知组件，支持不同类型的消息提示（成功、错误、警告、信息），
 * 具有淡入淡出动画效果，可自定义位置、持续时间和主题样式。
 *
 * 主要特性：
 * - 支持多种消息类型（success、error、warning、info）
 * - 可自定义显示位置（顶部、居中、底部）
 * - 支持亮色和暗色主题
 * - 自动居中显示，支持自定义偏移量
 * - 淡入淡出动画效果
 * - 自动隐藏功能
 *
 * @param {string} type - 消息类型，可选值：'success' | 'error' | 'warning' | 'info'
 * @param {string} message - 要显示的消息文本
 * @param {boolean} visible - 控制Toast是否显示
 * @param {function} onHide - Toast隐藏时的回调函数
 * @param {string} position - 显示位置，可选值：'top' | 'center' | 'bottom'，默认为'center'
 * @param {number} offset - 位置偏移量（像素），默认为0
 * @param {number} duration - 显示持续时间（毫秒），默认为2000ms
 * @param {string} theme - 主题类型，可选值：'light' | 'dark'，如果不传则使用Redux中的主题设置
 *
 * 使用示例：
 * <Toast
 *   type="success"
 *   message="操作成功！"
 *   visible={showToast}
 *   onHide={() => setShowToast(false)}
 *   position="top"
 *   duration={3000}
 * />
 */

import React, { useEffect, useRef, useState, useMemo } from 'react'
import { Animated, View, StyleSheet, Dimensions } from 'react-native'
import { Path, Svg, Rect, Circle, G, Defs, ClipPath } from 'react-native-svg'
import { jsTheme } from '@/theme/jstheme'
import { useSelector } from 'react-redux'
import Icon from '@/components/Icon'
import AlignAndroidText from '@/components/AlignAndroidText'

const SuccessIcon = () => {
    return (
        <Svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <Circle cx="11.0001" cy="10.9989" r="8.99888" fill="#3B8356" />
            <Rect
                width="6.30816"
                height="1.34694"
                rx="0.336735"
                transform="matrix(0.707107 0.707107 0.707107 -0.707107 5.82951 10.5781)"
                fill="white"
            />
            <Rect
                width="8.62244"
                height="1.34694"
                rx="0.336735"
                transform="matrix(0.707107 -0.707107 -0.707107 -0.707107 10.2907 15.0391)"
                fill="white"
            />
        </Svg>
    )
}

const ErrorIcon = () => {
    return (
        <Svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
        >
            <Circle cx="10.9999" cy="10.9989" r="8.99888" fill="#F0616D" />
            <Rect
                width="8.62244"
                height="1.34694"
                rx="0.336735"
                transform="matrix(0.707107 -0.707107 -0.707107 -0.707107 8.42725 14.5234)"
                fill="white"
            />
            <Rect
                width="8.62244"
                height="1.34694"
                rx="0.336735"
                transform="matrix(0.707107 0.707107 0.707107 -0.707107 7.4751 8.42578)"
                fill="white"
            />
        </Svg>
    )
}

const WarningIcon = () => {
    return (
        <Svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
        >
            <G clipPath="url(#clip0_8501_14659)">
                <Path
                    d="M7.98867 -0.000167501C5.85098 0.0343977 3.81286 0.909279 2.31533 2.43517C1.56592 3.18128 0.97463 4.07084 0.576813 5.05067C0.178995 6.03049 -0.0171842 7.08047 1.33156e-06 8.13783C-0.00114033 9.171 0.201592 10.1942 0.596582 11.1489C0.991572 12.1036 1.57106 12.971 2.30183 13.7013C3.03261 14.4316 3.90031 15.0106 4.85523 15.405C5.81014 15.7995 6.8335 16.0016 7.86667 15.9998H8.00933C10.1476 15.978 12.1899 15.1087 13.688 13.5828C15.1861 12.0568 16.0176 9.99884 16 7.8605C16.0025 6.81478 15.7958 5.77912 15.3922 4.81443C14.9885 3.84974 14.3961 2.97549 13.6497 2.2431C12.9032 1.51071 12.0179 0.93497 11.0457 0.549727C10.0736 0.164485 9.03416 -0.0224785 7.98867 -0.000167501ZM7 11.0278C6.9952 10.8971 7.0165 10.7668 7.06267 10.6444C7.10884 10.522 7.17894 10.41 7.26889 10.3151C7.35883 10.2201 7.46681 10.144 7.58651 10.0912C7.7062 10.0385 7.83522 10.0101 7.966 10.0078H7.984C8.24707 10.0083 8.49974 10.1107 8.68902 10.2934C8.87831 10.4761 8.98952 10.7249 8.99933 10.9878C9.00423 11.1186 8.98299 11.249 8.93686 11.3714C8.89072 11.4938 8.82062 11.6058 8.73065 11.7008C8.64069 11.7958 8.53268 11.8719 8.41294 11.9246C8.2932 11.9773 8.16415 12.0056 8.03333 12.0078H8.01534C7.75241 12.0068 7.50003 11.9043 7.31085 11.7217C7.12167 11.5392 7.01031 11.2906 7 11.0278ZM7.33333 8.33317V4.33317C7.33333 4.15635 7.40357 3.98679 7.5286 3.86176C7.65362 3.73674 7.82319 3.6665 8 3.6665C8.17681 3.6665 8.34638 3.73674 8.47141 3.86176C8.59643 3.98679 8.66667 4.15635 8.66667 4.33317V8.33317C8.66667 8.50998 8.59643 8.67955 8.47141 8.80457C8.34638 8.92959 8.17681 8.99983 8 8.99983C7.82319 8.99983 7.65362 8.92959 7.5286 8.80457C7.40357 8.67955 7.33333 8.50998 7.33333 8.33317Z"
                    fill="#FEBE55"
                />
            </G>
            <Defs>
                <ClipPath id="clip0_8501_14659">
                    <Rect width="16" height="16" fill="white" />
                </ClipPath>
            </Defs>
        </Svg>
    )
}

const ICONS = {
    success: <SuccessIcon />,
    error: <ErrorIcon />,
    warning: <WarningIcon />,
    info: <Icon size={20} className="text-[#FDBE54]" icon="&#xe601;" />,
}
const { width, height } = Dimensions.get('window')
export default function Toast({
    type,
    message,
    visible,
    onHide,
    position = 'top', // 'top' | 'center' | 'bottom'
    offset = -20,
    duration = 2000,
    theme,
    bgColor = 'colorText',
    textColor = 'colorText',
    isLogin = false,
}) {
    const fadeAnim = useRef(new Animated.Value(0)).current
    const [isAnimating, setIsAnimating] = useState(false)
    const [toastWidth, setToastWidth] = useState(0)
    const reduxTheme = useSelector((state) => state.user.theme)
    const toastTheme = theme || reduxTheme || 'dark'
    // const backgroundColor = toastTheme === 'dark' ? '#FFFFFF' : '#1F1F1F'
    const bgColorMap = {
        subtle: 'colorTextSubtle',
        colorText: 'colorText',
        success: 'toastSuccessBgColor',
        error: 'toastErrorBgColor',
    }
    const textColorMap = {
        colorText: 'bgColor',
        white: 'colorTextWhite',
    }

    const backgroundColor = useMemo(() => {
        if (isLogin) {
            if (type === 'success') {
                return jsTheme[toastTheme][bgColorMap['success']]
            } else if (type === 'error') {
                return jsTheme[toastTheme][bgColorMap['error']]
            }
        } else {
            return jsTheme[toastTheme][bgColorMap[bgColor]]
        }
    }, [toastTheme, bgColor, isLogin, type])

    useEffect(() => {
        if (visible) {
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
        }
    }, [visible, duration])

    if (!visible && !isAnimating) return null

    const getTopPosition = () => {
        switch (position) {
            case 'top':
                return height * 0.15 + offset
            case 'bottom':
                return height * 0.75 + offset
            case 'center':
            default:
                return height / 2 + offset
        }
    }

    const handleLayout = (e) => {
        const { width } = e.nativeEvent.layout
        setToastWidth(width)
    }
    // const getShadowStyle = (theme) => {
    //     if (theme === 'dark') {
    //         return {
    //             shadowColor: '#000',
    //             shadowOffset: { width: 0, height: 4 },
    //             shadowOpacity: 0.1,
    //             shadowRadius: 10,
    //             elevation: 6, // Android 阴影
    //             borderWidth: 1,
    //             borderColor: 'rgba(0, 0, 0, 0.04)', // 更淡的边界感
    //         }
    //     } else {
    //         return {
    //             shadowColor: '#000',
    //             shadowOffset: { width: 0, height: 2 },
    //             shadowOpacity: 0.08,
    //             shadowRadius: 6,
    //             elevation: 3,
    //             borderWidth: 1,
    //             borderColor: 'rgba(255, 255, 255, 0.06)',
    //         }
    //     }
    // }
    // const IconRender = ICONS[type]

    return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <Animated.View
                onLayout={handleLayout}
                style={[
                    styles.toastContainer,
                    {
                        top: getTopPosition(),
                        left: width / 2,
                        transform: [{ translateX: -toastWidth / 2 }],
                        opacity: fadeAnim,
                        backgroundColor,
                    },
                    // getShadowStyle(toastTheme),
                ]}
                // className={`bg-[${'--color-text-subtle'}]`}
            >
                {isLogin ? (
                    <AlignAndroidText
                        className={`${type === 'success' ? 'text-[--color-text-success]' : 'text-[--color-text-error]'}`}
                    >
                        {message}
                    </AlignAndroidText>
                ) : (
                    <View style={styles.contentRow}>
                        {type ? <View style={styles.iconSlot}>{ICONS[type]}</View> : null}
                        <AlignAndroidText
                            style={{
                                ...styles.toastText,
                                color: jsTheme[toastTheme][textColorMap[textColor]],
                            }}
                        >
                            {message}
                        </AlignAndroidText>
                    </View>
                )}
            </Animated.View>
        </View>
    )
}

const styles = StyleSheet.create({
    toastContainer: {
        position: 'absolute',
        borderRadius: 8,
        paddingHorizontal: 16,
        paddingVertical: 10,
        maxWidth: width * 0.9,
        zIndex: 9999,
    },
    contentRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    iconSlot: {
        width: 20,
        height: 20,
        marginRight: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    toastText: {
        flexShrink: 1,
        fontSize: 14,
        lineHeight: 20,
        textAlignVertical: 'center',
    },
})
