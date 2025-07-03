import React from 'react'
import { View, Keyboard, TouchableWithoutFeedback } from 'react-native'
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight'
const KeyboardAvoidingComponent = ({ children }) => {
    const keyboardHeight = useKeyboardHeight()
    return (
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={{ paddingBottom: keyboardHeight, flex: 1 }}>
                <View style={{ flex: 1, padding: 0 }}>{children}</View>
            </View>
        </TouchableWithoutFeedback>
    )
}

export default KeyboardAvoidingComponent
