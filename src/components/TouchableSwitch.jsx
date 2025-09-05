/**
 * TouchableSwitch 组件 - 可触摸的开关组件
 *
 * @param {Object} props - 组件属性
 * @param {boolean} props.isChecked - 开关状态，true为开启，false为关闭
 * @param {Function} props.onToggle - 切换开关时的回调函数，参数为当前状态
 * @param {number} props.containerWidth - 容器宽度，默认35
 * @param {number} props.containerHeight - 容器高度，默认18
 * @param {number} props.toggleSize - 开关按钮大小，默认20
 * @param {number} props.travelDistance - 开关按钮移动距离，默认18
 */
import React, { useState, useRef, useEffect } from 'react'
import { View, TouchableOpacity, StyleSheet, Animated, Easing } from 'react-native'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'

const TouchableSwitch = (props) => {
    const {
        isChecked,
        onToggle,
        containerWidth = 35,
        containerHeight = 18,
        toggleSize = 20,
        travelDistance = 18,
        animationDuration = 300,
    } = props
    const theme = useSelector((state) => state.user.theme)
    const toggleAnim = useRef(new Animated.Value(isChecked ? 1 : 0)).current
    const bgColorAnim = useRef(new Animated.Value(isChecked ? 1 : 0)).current
    // 当 isChecked 变化时运行动画
    useEffect(() => {
        // 开关按钮位置动画
        Animated.timing(toggleAnim, {
            toValue: isChecked ? 1 : 0,
            duration: animationDuration,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
        }).start()

        // 背景颜色动画
        Animated.timing(bgColorAnim, {
            toValue: isChecked ? 1 : 0,
            duration: animationDuration,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: false,
        }).start()
    }, [isChecked])
    // 计算开关按钮的平移距离
    const toggleTranslateX = toggleAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [1, travelDistance],
    })

    // 计算背景颜色
    const bgInterpolate = bgColorAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['#ccc', '#4a99e9'],
    })
    const styles = StyleSheet.create({
        container: {
            width: containerWidth,
            height: containerHeight,
            borderRadius: 12,
            justifyContent: 'center',
            paddingHorizontal: 0,
        },
        active: {
            backgroundColor: '#4a99e9',
        },
        toggle: {
            width: toggleSize,
            height: toggleSize,
            borderRadius: toggleSize / 2,
            backgroundColor: '#f5f5f5',
            elevation: 2,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 2,
            transform: [{ translateX: 1 }],
        },
    })
    return (
        <TouchableOpacity onPress={() => onToggle(isChecked)} activeOpacity={0.7}>
            <Animated.View style={[styles.container, { backgroundColor: bgInterpolate }]}>
                <Animated.View
                    style={[
                        styles.toggle,
                        {
                            transform: [{ translateX: toggleTranslateX }],
                        },
                    ]}
                />
            </Animated.View>
        </TouchableOpacity>
    )
}

export default TouchableSwitch
