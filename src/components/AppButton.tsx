import React, { ReactNode, useMemo } from 'react'
import {
    TouchableOpacity,
    ActivityIndicator,
    ViewStyle,
    StyleProp,
    Text,
    TextStyle,
} from 'react-native'
import { useSelector } from 'react-redux'

type ButtonType = 'primary' | 'green' | 'gray' | 'darkgray' | 'ghost' | 'text'

interface AppButtonProps {
    children: ReactNode
    onPress?: () => void
    loading?: boolean
    disabled?: boolean
    type?: ButtonType
    className?: string
    textClassName?: string
    style?: StyleProp<ViewStyle>
    textStyle?: StyleProp<TextStyle>
    activeOpacity?: number
}

const HAS_ROUNDED_CLASS_REGEX = /(^|\s)rounded(?:-[^\s]+)?(?=\s|$)/

const BUTTON_THEME_MAP = {
    light: {
        primary: {
            bg: 'bg-[#000000]',
            text: 'text-white',
            disabledBg: 'bg-[#D9D9D9]',
            disabledText: 'text-[#999999]',
        },
        green: {
            bg: 'bg-[#BCFF2F]',
            text: 'text-black',
            disabledBg: 'bg-[#F0F0F0]',
            disabledText: 'text-[#999999]',
        },
        gray: {
            bg: 'bg-[#F8F8F8]',
            text: 'text-black',
            disabledBg: 'bg-[--color-text-placeholder]',
            disabledText: 'text-[--color-text-subtle]',
        },
        darkgray: {
            bg: 'bg-[#383838]',
            text: 'text-white',
            disabledBg: 'bg-red-200',
            disabledText: 'text-white',
        },
        ghost: {
            bg: 'bg-transparent',
            text: 'text-black',
            disabledBg: 'bg-transparent',
            disabledText: 'text-[#999999]',
        },
        text: {
            bg: 'bg-transparent',
            text: 'text-[--color-text-green-deep]',
            disabledBg: 'bg-transparent',
            disabledText: 'text-[#999999]',
        },
    },
    dark: {
        primary: {
            bg: 'bg-[#b9f736]',
            text: 'text-black',
            disabledBg: 'bg-[#3A3A3A]',
            disabledText: 'text-[#888888]',
        },
        green: {
            bg: 'bg-[#BCFF2F]',
            text: 'text-black',
            disabledBg: 'bg-[#F0F0F0]',
            disabledText: 'text-[#999999]',
        },
        gray: {
            bg: 'bg-[#FFFFFF14]',
            text: 'text-[#FFFFFF]',
            disabledBg: 'bg-[--color-text-placeholder]',
            disabledText: 'text-[--color-text-subtle]',
        },
        darkgray: {
            bg: 'bg-[#383838]',
            text: 'text-white',
            disabledBg: 'bg-red-300',
            disabledText: 'text-white',
        },
        ghost: {
            bg: 'bg-transparent',
            text: 'text-white',
            disabledBg: 'bg-transparent',
            disabledText: 'text-[#777777]',
        },
        text: {
            bg: 'bg-transparent',
            text: 'text-[--color-text-green-deep]',
            disabledBg: 'bg-transparent',
            disabledText: 'text-[#777777]',
        },
    },
} as const

const AppButton = ({
    children,
    onPress,
    loading = false,
    disabled = false,
    type = 'primary',
    className = '',
    textClassName = 'text-[16px]',
    style,
    textStyle,
    activeOpacity = 0.8,
}: AppButtonProps) => {
    const { theme } = useSelector((state: any) => state.user)

    const currentTheme = theme === 'dark' ? 'dark' : 'light'
    const colorConfig = BUTTON_THEME_MAP[currentTheme][type]
    const isDisabled = disabled || loading

    const wrapperClassName = useMemo(() => {
        const bgClass = isDisabled ? colorConfig.disabledBg : colorConfig.bg
        const radiusClass = HAS_ROUNDED_CLASS_REGEX.test(className) ? '' : 'rounded-xl'

        return `h-12 items-center justify-center ${radiusClass} ${bgClass} ${className}`
    }, [isDisabled, colorConfig, className])

    const textColorClass = isDisabled ? colorConfig.disabledText : colorConfig.text

    return (
        <TouchableOpacity
            className={wrapperClassName}
            onPress={onPress}
            disabled={isDisabled}
            activeOpacity={activeOpacity}
            style={style}
        >
            {loading ? (
                <ActivityIndicator />
            ) : typeof children === 'string' || typeof children === 'number' ? (
                <Text
                    style={[
                        { fontFamily: 'androidFontMedium', includeFontPadding: false },
                        textStyle,
                    ]}
                    className={` ${textColorClass} ${textClassName}`}
                >
                    {children}
                </Text>
            ) : (
                children
            )}
        </TouchableOpacity>
    )
}

export default AppButton
