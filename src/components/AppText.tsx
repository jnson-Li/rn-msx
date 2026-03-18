import React from 'react'
import { Text as RNText, TextProps as RNTextProps, TextStyle } from 'react-native'

type FontFamily =
    | 'regular'
    | 'medium'
    | 'semibold'
    | 'bold'
    | 'pingfang-regular'
    | 'pingfang-medium'
    | 'pingfang-semibold'

interface AppTextProps extends RNTextProps {
    children: React.ReactNode
    className?: string
    fontFamily?: FontFamily
}

const fontFamilyMap: Record<FontFamily, TextStyle> = {
    regular: { fontWeight: '400' },
    medium: { fontFamily: 'MaisonNeueMedium' },
    semibold: { fontWeight: '600' },
    bold: { fontWeight: '700' },
    'pingfang-regular': { fontFamily: 'PingFangSC-Regular' },
    'pingfang-medium': { fontFamily: 'PingFangSC-Medium' },
    'pingfang-semibold': { fontFamily: 'PingFangSC-Semibold' },
}

const AppText = ({
    children,
    className = '',
    fontFamily = 'regular',
    style,
    ...props
}: AppTextProps) => {
    return (
        <RNText className={className} style={[fontFamilyMap[fontFamily], style]} {...props}>
            {children}
        </RNText>
    )
}

export default AppText
