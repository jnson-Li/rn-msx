import React, { use, useEffect, useState } from 'react'
import { View, Keyboard, TouchableWithoutFeedback } from 'react-native'
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight'
import { useSelector } from 'react-redux'
const KeyboardAvoidingComponent = ({ children }) => {
    const [keyboardHeight, setKeyboardHeight] = useState(0)
    const globalKeyboardHeight = useSelector((state) => state.globle.keyboardHeight)

    useEffect(() => {
        console.log('aaaaaaaa')
        setKeyboardHeight(globalKeyboardHeight)
    }, [globalKeyboardHeight])
    return (
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={{ paddingBottom: keyboardHeight, flex: 1 }}>
                <View style={{ flex: 1, padding: 0 }}>{children}</View>
            </View>
        </TouchableWithoutFeedback>
    )
}

export default KeyboardAvoidingComponent
