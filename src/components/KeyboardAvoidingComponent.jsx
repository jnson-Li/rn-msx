import React from 'react'
import {
    KeyboardAvoidingView,
    View,
    Platform,
    TouchableWithoutFeedback,
    Keyboard,
} from 'react-native'

const KeyboardAvoidingComponent = ({ children, enabled = true, ...rest }) => {
    return (
        <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            enabled={enabled}
            {...rest}
        >
            <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
                <View style={{ flex: 1 }}>{children}</View>
            </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
    )
}

export default KeyboardAvoidingComponent
