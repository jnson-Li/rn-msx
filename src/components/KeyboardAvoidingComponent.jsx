import React, { use, useEffect, useState } from 'react'
import { View, Keyboard, TouchableWithoutFeedback } from 'react-native'
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight'
import { useSelector } from 'react-redux'
const KeyboardAvoidingComponent = ({ children }) => {
    const globalKeyboardHeight = useSelector((state) => state.globle.keyboardHeight)
    return (
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={{ paddingBottom: globalKeyboardHeight, flex: 1 }}>
                <View style={{ flex: 1, padding: 0 }}>{children}</View>
            </View>
        </TouchableWithoutFeedback>
    )
}

export default KeyboardAvoidingComponent
