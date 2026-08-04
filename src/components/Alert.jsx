/**
 * Alert 组件 - 通用提示框组件
 *
 * 功能描述：
 * 这是一个可复用的提示框组件，支持多种类型的提示（成功、错误、警告、信息），
 * 具有淡入淡出动画效果，可自动消失，也可手动关闭。
 *
 * 参数说明：
 * @param {string} message - 提示信息内容，必填
 * @param {string} type - 提示类型，可选值：'info'|'success'|'warning'|'error'，默认为 'info'
 * @param {number} duration - 自动消失时间（毫秒），设置为 0 或 null 则不自动消失，默认为 3000ms
 * @param {function} onClose - 关闭时的回调函数，可选
 * @param {boolean} showCloseButton - 是否显示关闭按钮，默认为 true
 *
 * 使用示例：
 * <Alert
 *   message="操作成功！"
 *   type="success"
 *   duration={5000}
 *   onClose={() => console.log('Alert closed')}
 * />
 *
 * 样式特点：
 * - 支持深色/浅色主题切换
 * - 具有淡入淡出和滑入动画效果
 * - 水平居中显示，距离顶部100px
 * - 带有阴影效果，确保在最上层显示
 */

import React, { useState, useEffect } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, Animated, Dimensions } from 'react-native'
import Icon from '@/components/Icon'
import { useSelector } from 'react-redux'
import { Svg, Rect, Circle } from 'react-native-svg'
import { WarningIcon } from '@/assets/icon'

// 图标
const SuccessIcon = () => {
    return (
        <Svg
            width="22"
            height="22"
            viewBox="0 0 22 22"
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
            width="22"
            height="22"
            viewBox="0 0 22 22"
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

const Alert = ({ message, type = 'info', duration = 3000, onClose, showCloseButton = true }) => {
    const [visible, setVisible] = useState(true)
    const fadeAnim = new Animated.Value(0)
    const { width } = Dimensions.get('window')
    const theme = useSelector((state) => state.user.theme)
    const alertColors = {
        info: '#3498db',
        success: '#2ecc71',
        warning: '#f39c12',
        error: '#e74c3c',
    }

    const iconMap = {
        info: <SuccessIcon />,
        success: <SuccessIcon />,
        warning: <WarningIcon />,
        error: <ErrorIcon />,
    }
    useEffect(() => {
        Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
        }).start()

        if (duration) {
            const timer = setTimeout(() => {
                hideAlert()
            }, duration)
            return () => clearTimeout(timer)
        }
    }, [])

    const hideAlert = () => {
        Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
        }).start(() => {
            setVisible(false)
            onClose && onClose()
        })
    }

    if (!visible) return null

    return (
        <Animated.View
            style={[
                styles.container,
                {
                    backgroundColor: theme == 'light' ? '#000' : '#fff',
                    opacity: fadeAnim,
                    top: 100, // 距离顶部100px
                    left: width / 2 - 150, // 水平居中 (假设宽度300)
                    transform: [
                        {
                            translateY: fadeAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [-50, 0], // 从上向下滑入
                            }),
                        },
                    ],
                },
            ]}
        >
            <View className="flex-row items-center flex-1 gap-2">
                {iconMap[type]}
                <Text style={{ color: theme == 'light' ? '#fff' : '#000', lineHeight: 22 }}>
                    {message}
                </Text>
            </View>
            {showCloseButton && (
                <TouchableOpacity onPress={hideAlert} style={styles.closeButton}>
                    <Icon
                        size={20}
                        style={{ color: theme == 'light' ? '#fff' : '#000' }}
                        icon="&#xe63e;"
                    />
                </TouchableOpacity>
            )}
        </Animated.View>
    )
}

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        width: 300,
        height: 50,
        paddingHorizontal: 15,
        borderRadius: 5,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
        elevation: 3,
        zIndex: 1000, // 确保在最上层
    },

    closeButton: {
        alignItems: 'end',
        marginLeft: 10,
        padding: 5,
    },
})

export default Alert
