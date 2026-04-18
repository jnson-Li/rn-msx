import React, { useState, useRef, useEffect } from 'react'
import { View, TextInput, Text, StyleSheet } from 'react-native'
import { jsTheme } from '@/theme/jstheme'
import { useSelector } from 'react-redux'
const VerificationCodeInput = ({ getCodeValue }) => {
    const [code, setCode] = useState('')
    const inputRef = useRef(null)
    const theme = useSelector((state) => state.user.theme)
    // 组件挂载后自动聚焦（Modal 有动画，稍微延迟）
    useEffect(() => {
        const timer = setTimeout(() => {
            inputRef.current?.focus()
        }, 300)
        return () => clearTimeout(timer)
    }, [])

    const handleChangeText = (text) => {
        const numericText = text.replace(/[^0-9]/g, '').slice(0, 6)
        setCode(numericText)
        getCodeValue(numericText)
    }

    const digits = Array.from({ length: 6 }, (_, i) => code[i] || '')
    const activeIndex = code.length < 6 ? code.length : 5

    return (
        <View style={styles.container}>
            {/*
             * 真实输入框：铺满整个容器、完全透明。
             * 用户点击区域内任意位置 → 直接触发此 TextInput 获焦 → 键盘弹出。
             * 不使用 left:-9999，避免 Android 拒绝对边界外控件弹键盘。
             */}
            <TextInput
                ref={inputRef}
                value={code}
                onChangeText={handleChangeText}
                keyboardType="numeric"
                maxLength={6}
                style={styles.hiddenInput}
                caretHidden
                autoCorrect={false}
                submitBehavior="blurAndSubmit"
                showSoftInputOnFocus
                textContentType="oneTimeCode"
            />

            {/*
             * 展示层：pointerEvents="none" 让触摸事件穿透到下方的 TextInput，
             * 纯粹用于视觉展示，不拦截任何手势。
             */}
            <View style={styles.inputsContainer} pointerEvents="none">
                {digits.map((digit, index) => (
                    <View
                        key={index}
                        className="bg-[--color-background-primary100]"
                        style={[
                            styles.inputContainer,
                            // index === activeIndex && {
                            //     borderWidth: 1,
                            //     borderColor: jsTheme[theme].colorTextGreen,
                            // },
                        ]}
                    >
                        <Text className="text-[--color-text]" style={styles.digitText}>
                            {digit}
                        </Text>
                    </View>
                ))}
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        width: '100%',
        height: 42,
        marginVertical: 20,
    },
    // 铺满容器、透明，接收所有触摸与键盘输入
    hiddenInput: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        opacity: 0,
        color: 'transparent',
    },
    // 展示层铺满容器
    inputsContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        flexDirection: 'row',
        gap: 10,
    },
    inputContainer: {
        flex: 1,
        height: 42,
        borderRadius: 6,
        justifyContent: 'center',
        alignItems: 'center',
    },
    digitText: {
        fontSize: 18,
        textAlign: 'center',
    },
})

export default VerificationCodeInput
