/**
 * 自定义按钮组件
 *
 * 这是一个基于gluestack-ui Button组件的封装，提供了统一的按钮样式和交互功能
 *
 * @param {Function} onPress - 按钮点击事件处理函数
 * @param {boolean} isDisabled - 是否禁用按钮，默认为false
 * @param {string} type - 按钮类型，决定背景颜色
 *   - 'green': 绿色背景 (--color-text-up)
 *   - 'red': 红色背景 (--color-text-down)
 *   - 'black': 黑色背景 (--color-text)
 *   - 'disable': 禁用状态背景 (--color-background-primary100)
 * @param {string} title - 按钮显示的文本内容
 * @param {boolean} isRounded - 是否使用圆角样式，默认为false
 * @param {number} height - 按钮高度，默认为44
 * @param {string} fontColor - 文字颜色，默认为'--color-text'
 *
 * @example
 * <Button
 *   onPress={() => console.log('按钮被点击')}
 *   type="green"
 *   title="确认"
 *   isRounded={true}
 * />
 */
import React from 'react'
import { View, Pressable } from 'react-native'
import { useSelector } from 'react-redux'
import AppText from '@/components/AppText'
import { proportStyles } from '@/styles/proportStyles'
import { ps } from '@/utils/size-matters'
import { jsTheme } from '@/theme/jstheme'

const resolveThemeColorToken = (token, themeColors, fallback) => {
    const tokenMap = {
        '--color-text': themeColors.colorText,
        '--color-text-up': themeColors.colorTextUp,
        '--color-text-down': themeColors.colorTextDown,
        '--color-text-green': themeColors.colorTextGreen,
        '--color-text-subtle-weak': themeColors.colorTextSubtleWeak,
        '--color-background-primary100': themeColors.colorBackgroundPrimary100,
    }

    return tokenMap[token] || fallback || token
}

export default function Button({
    onPress,
    isDisabled = false,
    type = 'green',
    title,
    isRounded = false,
    isOutline = false, // 新增：镂空按钮
    height = 44,
    borderRadius = 0,
    fontColor = '--color-text',
    icon = null, // 新增：图标组件
    iconPosition = 'left', // 新增：图标位置 'left' | 'right'
    iconGap = 8, // 新增：图标与文字间距
    ...props
}) {
    const { theme, priceColorConfig } = useSelector((state) => state.user)
    const themeColors = jsTheme[theme]
    const bgColorMap = {
        green: priceColorConfig?.upColor || '#00C805',
        red: priceColorConfig?.downColor || '#FF5000',
        black: themeColors.colorText,
        disable: themeColors.colorBackgroundPrimary100,
        yellow: themeColors.colorTextGreen,
    }

    const backgroundColor = bgColorMap[type]

    // console.log('backgroundColor', backgroundColor)

    const borderColorMap = {
        green: priceColorConfig?.upColor || '#00C805',
        red: priceColorConfig?.downColor || '#FF5000',
        black: themeColors.colorText,
        disable: themeColors.colorBackgroundPrimary100,
        yellow: themeColors.colorTextGreen,
    }

    const borderColor = borderColorMap[type]

    // 镂空按钮的文字颜色使用背景色
    const textColorToken = isOutline ? backgroundColor : isDisabled ? '--color-text' : fontColor
    const textColor = resolveThemeColorToken(textColorToken, themeColors, fontColor)
    const textClassName = 'font-[500]'

    // 禁用时去掉外部传入的 backgroundColor，让 className 的禁用色生效
    const { backgroundColor: _propBgColor, ...restStyle } = props.style || {}
    const resolvedStyle = isDisabled
        ? restStyle
        : {
              backgroundColor: isOutline ? 'transparent' : backgroundColor,
              borderColor: isOutline ? borderColor : undefined,
              ...restStyle,
              backgroundColor: _propBgColor ?? (isOutline ? 'transparent' : backgroundColor),
          }
    const textStyle = {
        lineHeight: ps(height),
        ...proportStyles.fontSize16,
        color: textColor,
    }

    return (
        <Pressable
            onPress={onPress}
            disabled={isDisabled}
            style={[
                {
                    // height,
                    borderRadius: isRounded ? ps(height) / 2 : borderRadius,
                    borderWidth: isOutline ? 1 : 0,
                    ...resolvedStyle,
                },
                proportStyles[`h${height}`],
            ]}
            className={`w-full ${isDisabled ? 'bg-[--color-text-subtle-weak]' : isOutline ? 'bg-transparent' : ''} ${isRounded ? 'rounded-full' : ''} flex-row items-center justify-center`}
        >
            <View className="flex-row items-center justify-center">
                {icon && iconPosition === 'left' && (
                    <View style={{ marginRight: title ? iconGap : 0, marginBottom: -4 }}>
                        {icon}
                    </View>
                )}

                {title && (
                    <AppText
                        fontFamily="medium"
                        className={textClassName}
                        style={textStyle}
                        useFontForAllLanguages={/\d/.test(String(title))}
                    >
                        {title}
                    </AppText>
                )}

                {icon && iconPosition === 'right' && (
                    <View style={{ marginLeft: title ? iconGap : 0, marginBottom: -4 }}>
                        {icon}
                    </View>
                )}
            </View>
        </Pressable>
    )
}
