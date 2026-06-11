import React, { useState, useRef, useEffect } from 'react'
import {
    View,
    TextInput,
    StyleSheet,
    TouchableWithoutFeedback,
    InteractionManager,
    Platform,
} from 'react-native'
import { jsTheme } from '@/theme/jstheme'
import { useSelector } from 'react-redux'
import AppText from '@/components/AppText'
const CodeInput = ({ getCodeValue }) => {
    const [code, setCode] = useState('')
    const [focused, setFocused] = useState(false)
    const inputRef = useRef(null)
    const theme = useSelector((state) => state.user.theme)

    const focusInput = () => {
        inputRef.current?.focus()
    }

    // iOS Modal 展示动画期间，首次 focus 很容易被系统吞掉，所以在交互结束后重试几次
    useEffect(() => {
        const timers = []
        const interactionTask = InteractionManager.runAfterInteractions(() => {
            focusInput()

            timers.push(setTimeout(focusInput, 100))

            if (Platform.OS === 'ios') {
                timers.push(setTimeout(focusInput, 300))
                timers.push(setTimeout(focusInput, 600))
            }
        })

        return () => {
            interactionTask.cancel?.()
            timers.forEach(clearTimeout)
        }
    }, [])

    const handleChangeText = (text) => {
        const numericText = text.replace(/[^0-9]/g, '').slice(0, 6)
        setCode(numericText)
        getCodeValue(numericText)
    }

    const digits = Array.from({ length: 6 }, (_, i) => code[i] || '')
    const activeIndex = code.length < 6 ? code.length : 5

    return (
        <TouchableWithoutFeedback onPress={() => inputRef.current?.focus()}>
            <View style={styles.container}>
                {/*
                 * 真实输入框：铺满整个容器、完全透明。
                 * iOS 上 opacity:0 的视图不响应触摸，改用外层 TouchableWithoutFeedback 显式 focus。
                 */}
                <TextInput
                    ref={inputRef}
                    value={code}
                    onChangeText={handleChangeText}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    keyboardType="numeric"
                    maxLength={6}
                    style={styles.hiddenInput}
                    autoFocus
                    caretHidden
                    autoCorrect={false}
                    submitBehavior="blurAndSubmit"
                    showSoftInputOnFocus
                    textContentType="oneTimeCode"
                />

                {/*
                 * 展示层：pointerEvents="none" 让触摸事件穿透到外层 TouchableWithoutFeedback，
                 * 纯粹用于视觉展示，不拦截任何手势。
                 */}
                <View style={styles.inputsContainer} pointerEvents="none">
                    {digits.map((digit, index) => (
                        <View
                            key={index}
                            className="bg-[--color-background-primary100]"
                            style={[
                                styles.inputContainer,
                                {
                                    borderColor:
                                        focused && index === activeIndex
                                            ? jsTheme[theme].colorTextGreen
                                            : theme === 'dark'
                                              ? 'rgba(255, 255, 255, 0.18)'
                                              : '#D9D9D9',
                                },
                            ]}
                        >
                            <AppText
                                className="text-[--color-text]"
                                style={styles.digitText}
                                fontFamily="regular"
                            >
                                {digit}
                            </AppText>
                        </View>
                    ))}
                </View>
            </View>
        </TouchableWithoutFeedback>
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
        height: 60,
        borderRadius: 12,
        borderWidth: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    digitText: {
        fontSize: 24,
        textAlign: 'center',
    },
})

export default CodeInput
