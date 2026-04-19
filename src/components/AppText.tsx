import React from 'react'
import { Text as RNText, TextProps as RNTextProps, TextStyle } from 'react-native'
import { useTranslation } from 'react-i18next'

type FontFamily = 'regular' | 'medium' | 'semibold' | 'bold'

interface AppTextProps extends RNTextProps {
    children: React.ReactNode
    className?: string
    fontFamily?: FontFamily
    useFontForAllLanguages?: boolean
}

const enFontFamilyMap: Record<FontFamily, TextStyle> = {
    regular: { fontFamily: 'MaisonNeueBook' },
    medium: { fontFamily: 'MaisonNeueMedium' },
    semibold: { fontFamily: 'MaisonNeueDemi' },
    bold: { fontFamily: 'MaisonNeueDemi' },
}

const defaultFontWeightMap: Record<FontFamily, TextStyle> = {
    regular: { fontWeight: '400' },
    medium: { fontWeight: '500' },
    semibold: { fontWeight: '600' },
    bold: { fontWeight: '700' },
}

const AppText = ({
    children,
    className = '',
    fontFamily = 'regular',
    useFontForAllLanguages = false,
    style,
    ...props
}: AppTextProps) => {
    const { i18n } = useTranslation()
    const isEnglish = i18n.resolvedLanguage?.startsWith('en') || i18n.language?.startsWith('en')
    const shouldUseCustomFont = useFontForAllLanguages || isEnglish
    const textStyle = shouldUseCustomFont
        ? enFontFamilyMap[fontFamily]
        : defaultFontWeightMap[fontFamily]

    return (
        <RNText className={className} style={[textStyle, style]} {...props}>
            {children}
        </RNText>
    )
}

export default AppText
