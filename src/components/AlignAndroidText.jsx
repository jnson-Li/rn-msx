import React from 'react'
import { Text, Platform } from 'react-native'

const AlignAndroidText = ({ className, style, children, fontWeight = 'normal', ...props }) => {
    const fontFamily =
        Platform.OS === 'android'
            ? fontWeight === 'medium'
                ? 'androidFontMedium'
                : 'androidFont'
            : undefined

    return (
        <Text
            {...props}
            className={className}
            style={[{ fontFamily, includeFontPadding: false }, style]}
        >
            {children}
        </Text>
    )
}

export default AlignAndroidText
