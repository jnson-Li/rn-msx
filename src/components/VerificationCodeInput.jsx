import React, { useState, useRef, useEffect } from 'react'
import {
    View,
    TextInput,
    Text,
    StyleSheet,
    TouchableWithoutFeedback,
    Keyboard,
    Alert,
    Platform,
} from 'react-native'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'

const VerificationCodeInput = ({ getCodeValue }) => {
    const [code, setCode] = useState(['', '', '', '', '', ''])
    const inputs = useRef([])
    const { theme, userInfo } = useSelector((state) => state.user)
    // 组件挂载后自动聚焦
    useEffect(() => {
        const timer = setTimeout(() => {
            if (inputs.current[0] && inputs.current[0].focus) {
                inputs.current[0].focus()
            }
        }, 150)

        return () => clearTimeout(timer)
    }, [])
    // 处理文本变化
    const handleChangeText = (text, index) => {
        // 只允许数字输入
        const numericText = text.replace(/[^0-9]/g, '')

        if (numericText) {
            const newCode = [...code]
            newCode[index] = numericText.slice(0, 1) // 只取第一个数字
            setCode(newCode)

            // 自动跳转到下一个输入框
            if (index < 5) {
                inputs.current[index + 1].focus()
            }
            if (index == 5) {
                getCodeValue(newCode.join(''))
            }
        }
    }
    console.log('验证码', code)

    // 处理键盘按键事件（主要用于处理删除键）
    const handleKeyPress = (e, index) => {
        if (e.nativeEvent.key === 'Backspace') {
            const newCode = [...code]

            // 如果当前输入框有内容，删除内容但保持焦点
            if (newCode[index]) {
                newCode[index] = ''
                setCode(newCode)
            }
            // 如果当前输入框为空，则删除前一个输入框的内容并聚焦
            else if (index > 0) {
                newCode[index - 1] = ''
                setCode(newCode)
                inputs.current[index - 1].focus()
            }
        }
    }

    // 渲染输入框
    const renderInputs = () => {
        return code.map((digit, index) => (
            <View key={index} style={styles.inputContainer}>
                <TextInput
                    className="bg-[--color-background-primary100]"
                    ref={(ref) => (inputs.current[index] = ref)}
                    style={styles.input}
                    value={digit}
                    onChangeText={(text) => handleChangeText(text, index)}
                    onKeyPress={(e) => handleKeyPress(e, index)}
                    keyboardType="number-pad"
                    maxLength={1}
                    selectTextOnFocus
                    textContentType="oneTimeCode"
                />
            </View>
        ))
    }

    return (
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={styles.container}>
                <View style={styles.inputsContainer}>{renderInputs()}</View>
            </View>
        </TouchableWithoutFeedback>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginVertical: 20,
    },

    inputsContainer: {
        display: 'flex',
        gap: 10,
        flexDirection: 'row',
        justifyContent: 'space-around',
        width: '100%',
    },
    inputContainer: {
        flex: 1,
        height: 60,
        justifyContent: 'center',
        alignItems: 'center',
    },
    input: {
        width: '100%',
        height: 45,
        borderRadius: 10,
        textAlign: 'center',
        fontSize: 22,
        fontWeight: 'bold',
        color: '#333',
    },
    cursor: {
        width: 2,
        height: 20,
        backgroundColor: '#007AFF',
        marginTop: 5,
    },
    note: {
        fontSize: 14,
        color: '#888',
    },
})

export default VerificationCodeInput
