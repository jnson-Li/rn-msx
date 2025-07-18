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
import React, { useState } from 'react'
import { View, TouchableOpacity, StyleSheet } from 'react-native'
const TouchableSwitch = (props) => {
    const { isChecked, onToggle, containerWidth, containerHeight, toggleSize, travelDistance } =
        props

    const styles = StyleSheet.create({
        container: {
            width: containerWidth || 35,
            height: containerHeight || 18,
            borderRadius: 12,
            // backgroundColor: '#ccc',
            justifyContent: 'center',
            paddingHorizontal: 0,
        },
        active: {
            backgroundColor: '#fff',
        },
        toggle: {
            width: toggleSize || 20,
            height: toggleSize || 20,
            borderRadius: 12,
            // backgroundColor: '#f5f5f5',
            elevation: 2,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 2,
            transform: [{ translateX: 1 }],
        },
        toggleOn: {
            transform: [{ translateX: travelDistance || 18 }],
        },
    })
    return (
        <TouchableOpacity onPress={() => onToggle(isChecked)} activeOpacity={0.7}>
            <View
                style={[styles.container, isChecked ? styles.active : null]}
                className="bg-[#EAEAEA]"
            >
                <View
                    style={[styles.toggle, isChecked ? styles.toggleOn : null]}
                    className="bg-[--bg-color]"
                ></View>
            </View>
        </TouchableOpacity>
    )
}

export default TouchableSwitch
