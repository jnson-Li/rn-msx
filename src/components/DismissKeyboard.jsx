import React from 'react'
import {
    Keyboard,
    TouchableWithoutFeedback,
    View,
    StyleSheet,
    TextInput,
    Button,
} from 'react-native'

const DismissKeyboard = ({ children }) => (
    <TouchableWithoutFeedback
        onPress={() => {
            Keyboard.dismiss()
        }}
        accessible={false}
    >
        {children}
    </TouchableWithoutFeedback>
)

export default DismissKeyboard
