import React from 'react'
import { Text as RNText, TextProps as RNTextProps, TextStyle } from 'react-native'
import { useTranslation } from 'react-i18next'

export type FontFamily = 'regular' | 'medium' | 'semibold' | 'bold'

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

export const getAppFontStyle = ({
    fontFamily = 'regular',
    useFontForAllLanguages = false,
    isEnglish = false,
}: {
    fontFamily?: FontFamily
    useFontForAllLanguages?: boolean
    isEnglish?: boolean
} = {}): TextStyle => {
    const shouldUseCustomFont = useFontForAllLanguages || isEnglish

    return shouldUseCustomFont ? enFontFamilyMap[fontFamily] : defaultFontWeightMap[fontFamily]
}

export const useAppFontStyle = ({
    fontFamily = 'regular',
    useFontForAllLanguages = false,
}: {
    fontFamily?: FontFamily
    useFontForAllLanguages?: boolean
} = {}): TextStyle => {
    const { i18n } = useTranslation()
    const isEnglish = i18n.resolvedLanguage?.startsWith('en') || i18n.language?.startsWith('en')

    return getAppFontStyle({
        fontFamily,
        useFontForAllLanguages,
        isEnglish,
    })
}

const AppText = ({
    children,
    className = '',
    fontFamily = 'regular',
    useFontForAllLanguages = false,
    style,
    ...props
}: AppTextProps) => {
    const textStyle = useAppFontStyle({
        fontFamily,
        useFontForAllLanguages,
    })

    return (
        <RNText
            className={className}
            style={[textStyle, style, { includeFontPadding: false }]}
            {...props}
        >
            {children}
        </RNText>
    )
}

export default AppText
