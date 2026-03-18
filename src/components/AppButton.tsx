import React, { ReactNode, useMemo } from 'react'
import { TouchableOpacity, ActivityIndicator, ViewStyle, StyleProp } from 'react-native'
import { useSelector } from 'react-redux'
import AlignAndroidText from './AlignAndroidText'

type ButtonType = 'primary' | 'secondary' | 'success' | 'danger' | 'ghost' | 'text'

interface AppButtonProps {
    children: ReactNode
    onPress?: () => void
    loading?: boolean
    disabled?: boolean
    type?: ButtonType
    className?: string
    textClassName?: string
    style?: StyleProp<ViewStyle>
    textStyle?: any
    activeOpacity?: number
}

const BUTTON_THEME_MAP = {
    light: {
        primary: {
            bg: 'bg-[#000000]',
            text: 'text-white',
            disabledBg: 'bg-[#D9D9D9]',
            disabledText: 'text-[#999999]',
        },
        secondary: {
            bg: 'bg-[#F5F5F5]',
            text: 'text-black',
            disabledBg: 'bg-[#F0F0F0]',
            disabledText: 'text-[#999999]',
        },
        success: {
            bg: 'bg-[--color-text-green]',
            text: 'text-black',
            disabledBg: 'bg-[--color-text-placeholder]',
            disabledText: 'text-[--color-text-subtle]',
        },
        danger: {
            bg: 'bg-red-500',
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
        secondary: {
            bg: 'bg-[#1F1F1F]',
            text: 'text-white',
            disabledBg: 'bg-[#2A2A2A]',
            disabledText: 'text-[#777777]',
        },
        success: {
            bg: 'bg-[--color-text-green]',
            text: 'text-black',
            disabledBg: 'bg-[--color-text-placeholder]',
            disabledText: 'text-[--color-text-subtle]',
        },
        danger: {
            bg: 'bg-red-500',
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
    textClassName = '',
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

        return `h-12 items-center justify-center rounded-xl ${bgClass} ${className}`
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
                <AlignAndroidText
                    fontWeight="medium"
                    className={`text-[16px] ${textColorClass} ${textClassName}`}
                    style={[textStyle]}
                >
                    {children}
                </AlignAndroidText>
            ) : (
                children
            )}
        </TouchableOpacity>
    )
}

export default AppButton
