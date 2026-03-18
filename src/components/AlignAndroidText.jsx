import React from 'react'
import { Text, Platform } from 'react-native'

const AlignAndroidText = ({ className, style, children, fontWeight = 'normal', ...props }) => {
    const [fontFamily, setFontFamily] = React.useState('')
    React.useEffect(() => {
        if (Platform.OS == 'android') {
            const fontFamily = fontWeight == 'medium' ? 'androidFontMedium' : 'androidFont'
            setFontFamily(fontFamily)
        }
    }, [fontWeight])
    return (
        <Text
            {...props}
            className={className}
            style={{ fontFamily: fontFamily, includeFontPadding: false, ...style }}
        >
            {children}
        </Text>
    )
}

export default AlignAndroidText
