import React, { ReactNode, useMemo } from 'react'
import {
    Pressable,
    ActivityIndicator,
    View,
    ViewStyle,
    StyleProp,
    Text,
    TextStyle,
} from 'react-native'
import { useSelector } from 'react-redux'
import AppText from '@/components/AppText'
type ButtonType =
    | 'primary'
    | 'green'
    | 'gray'
    | 'darkgray'
    | 'deal'
    | 'withdraw'
    | 'darkdeal'
    | 'contrast'
    | 'inviteOutline'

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
    themeOverride?: 'light' | 'dark'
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
        black: {
            bg: 'bg-[#FFFFFF14]',
            text: 'text-[#FFFFFF]',
            disabledBg: 'bg-[--color-text-placeholder]',
            disabledText: 'text-[--color-text-subtle]',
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
        deal: {
            bg: 'bg-[#00C805]',
            text: 'text-[#FFFFFF]',
            disabledBg: 'bg-[#F8F8F8]',
            disabledText: 'text-[#999999]',
        },
        withdraw: {
            bg: 'bg-[#000000]',
            text: 'text-[#FFFFFF]',
            disabledBg: 'bg-[--color-text-subtle-weak]',
            disabledText: 'text-[#FFFFFF]',
        },
        darkdeal: {
            bg: 'bg-[--color-bg-rh]',
            text: 'text-[#000000]',
            disabledBg: 'bg-[#AFAFAF]',
            disabledText: 'text-[#FFFFFF]',
        },
        contrast: {
            bg: 'bg-[#000000]',
            text: 'text-[#FFFFFF]',
            disabledBg: 'bg-[#EAEAEA]',
            disabledText: 'text-[#AFAFAF]',
        },
        hollowout: {
            bg: 'bg-transparent',
            text: 'text-[#FFFFFF]',
            disabledBg: 'bg-[#EAEAEA]',
            disabledText: 'text-[#AFAFAF]',
        },
        inviteOutline: {
            bg: 'bg-transparent',
            text: 'text-[--color-text]',
            disabledBg: 'bg-transparent',
            disabledText: 'text-[--color-text-subtle]',
        },
    },
    dark: {
        primary: {
            bg: 'bg-[#b9f736]',
            text: 'text-black',
            disabledBg: 'bg-[#3A3A3A]',
            disabledText: 'text-[#888888]',
        },
        black: {
            bg: 'bg-[#FFFFFF14]',
            text: 'text-[#FFFFFF]',
            disabledBg: 'bg-[--color-text-placeholder]',
            disabledText: 'text-[--color-text-subtle]',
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
        deal: {
            bg: 'bg-[#00C805]',
            text: 'text-[#000000]',
            disabledBg: 'bg-[#ffffff14]',
            disabledText: 'text-[#999999]',
        },
        withdraw: {
            bg: 'bg-[#BCFF2F]',
            text: 'text-[#000000]',
            disabledBg: 'bg-[--color-text-subtle-weak]',
            disabledText: 'text-[#FFFFFF]',
        },
        darkdeal: {
            bg: 'bg-[#FFFFFF]',
            text: 'text-[#000000]',
            disabledBg: 'bg-[#AFAFAF]',
            disabledText: 'text-[#FFFFFF]',
        },
        contrast: {
            bg: 'bg-[#FFFFFF]',
            text: 'text-[#000000]',
            disabledBg: 'bg-[rgba(255,255,255,0.2)]',
            disabledText: 'text-[rgba(255,255,255,0.4)]',
        },
        hollowout: {
            bg: 'bg-transparent',
            text: 'text-[#FFFFFF]',
            disabledBg: 'bg-[#EAEAEA]',
            disabledText: 'text-[#AFAFAF]',
        },
        inviteOutline: {
            bg: 'bg-transparent',
            text: 'text-[#FFFFFF]',
            disabledBg: 'bg-transparent',
            disabledText: 'text-[rgba(255,255,255,0.4)]',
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
    themeOverride,
}: AppButtonProps) => {
    const { theme } = useSelector((state: any) => state.user)

    const currentTheme = themeOverride ?? (theme === 'dark' ? 'dark' : 'light')
    const colorConfig = BUTTON_THEME_MAP[currentTheme][type]
    const isDisabled = disabled || loading

    const wrapperClassName = useMemo(() => {
        const bgClass = isDisabled ? colorConfig.disabledBg : colorConfig.bg
        const radiusClass = HAS_ROUNDED_CLASS_REGEX.test(className) ? '' : 'rounded-xl'

        return `h-12 items-center justify-center overflow-hidden ${radiusClass} ${bgClass} ${className}`
    }, [isDisabled, colorConfig, className])

    const textColorClass = isDisabled ? colorConfig.disabledText : colorConfig.text

    return (
        <Pressable
            className={wrapperClassName}
            onPress={onPress}
            disabled={isDisabled}
            style={style}
        >
            {({ pressed }) => (
                <>
                    {loading ? (
                        <ActivityIndicator />
                    ) : typeof children === 'string' || typeof children === 'number' ? (
                        <AppText
                            style={[textStyle]}
                            className={` ${textColorClass} ${textClassName}`}
                            fontFamily="medium"
                        >
                            {children}
                        </AppText>
                    ) : (
                        children
                    )}

                    {pressed && !isDisabled ? (
                        <View
                            pointerEvents="none"
                            className="absolute inset-0 bg-[#000000]"
                            style={{ opacity: 0.2 }}
                        />
                    ) : null}
                </>
            )}
        </Pressable>
    )
}

export default AppButton
