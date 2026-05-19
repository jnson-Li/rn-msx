import React, { useCallback, useMemo, useState } from 'react'
import { Pressable, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'
import AppText from '@/components/AppText'
import { jsTheme } from '@/theme/jstheme'

export type SortOrder = 'none' | 'asc' | 'desc'

const NEXT_ORDER_MAP: Record<SortOrder, SortOrder> = {
    none: 'asc',
    asc: 'desc',
    desc: 'none',
}

export type SortToggleProps = {
    label: React.ReactNode
    value?: SortOrder
    defaultValue?: SortOrder
    onChange?: (order: SortOrder) => void
    textStyle?: StyleProp<TextStyle>
    containerStyle?: StyleProp<ViewStyle>
    disabled?: boolean
    /** 覆盖 Redux 主题色，用于 forceDark 弹窗等场景 */
    themeColors?: (typeof jsTheme)[keyof typeof jsTheme]
}

export default function SortToggle({
    label,
    value,
    defaultValue = 'none',
    onChange,
    textStyle,
    containerStyle,
    disabled = false,
    themeColors: themeColorsOverride,
}: SortToggleProps) {
    const theme = useSelector((state: any) => state.user.theme)
    const [innerValue, setInnerValue] = useState<SortOrder>(defaultValue)
    const order: SortOrder = value ?? innerValue
    const colors = themeColorsOverride ?? jsTheme[theme as keyof typeof jsTheme]

    const iconInactiveColor = colors.colorIconWeak
    const iconActiveColor = colors.colorIcon
    const textColor = order === 'none' ? colors.colorTextSubtle : colors.colorText

    // 这里的两个 SVG 几何方向与命名相反：
    // 第一个 path 实际是“向下三角”，第二个 path 实际是“向上三角”。
    const upColor = order === 'asc' ? iconActiveColor : iconInactiveColor
    const downColor = order === 'desc' ? iconActiveColor : iconInactiveColor

    const handlePress = useCallback(() => {
        if (disabled) return
        const next = NEXT_ORDER_MAP[order] || 'none'
        if (value === undefined) {
            setInnerValue(next)
        }
        onChange?.(next)
    }, [disabled, order, value, onChange])

    const mergedTextStyle = useMemo(
        () => [{ fontSize: 34 / 2, color: textColor }, textStyle],
        [textColor, textStyle],
    )

    return (
        <Pressable
            onPress={handlePress}
            className="flex-row items-center"
            style={containerStyle}
            disabled={disabled}
        >
            <AppText fontFamily="regular" style={mergedTextStyle}>
                {label}
            </AppText>
            <View className="ml-[4px]">
                <Svg width="7" height="5" viewBox="0 0 7 5" fill="none">
                    <Path
                        d="M0.115747 4.05225C-0.186253 4.45725 0.137746 5.00025 0.682746 5.00025H6.31675C6.86175 5.00025 7.18675 4.45725 6.88375 4.05225L4.06675 0.27225C3.79675 -0.09075 3.20275 -0.09075 2.93275 0.27225L0.115747 4.05225Z"
                        fill={upColor}
                    />
                </Svg>
                <View style={{ height: 2 }} />

                <Svg width="7" height="5" viewBox="0 0 7 5" fill="none">
                    <Path
                        d="M6.88413 0.947994C7.18613 0.542994 6.86213 -5.73409e-06 6.31713 -5.78173e-06L0.683131 -6.27427e-06C0.138131 -6.32192e-06 -0.186868 0.542993 0.116132 0.947994L2.93313 4.72799C3.20313 5.09099 3.79713 5.09099 4.06713 4.72799L6.88413 0.947994Z"
                        fill={downColor}
                    />
                </Svg>
            </View>
        </Pressable>
    )
}
