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
import { Button as UIButton, ButtonText } from '@/components/ui'
import { TouchableOpacity } from 'react-native'
export default function Button({
    onPress,
    isDisabled = false,
    type = 'green',
    title,
    isRounded = false,
    height = 44,
    fontColor = '--color-text',
}) {
    const bgColorMap = {
        green: '--color-text-up',
        red: '--color-text-down',
        black: '--color-text',
        disable: '--color-background-primary100',
    }

    const backgroundColor = bgColorMap[type]
    return (
        <UIButton
            onPress={onPress}
            isDisabled={isDisabled}
            style={{ height }}
            className={`w-full  bg-[${backgroundColor}] ${isRounded ? 'rounded-full' : ''}`}
        >
            <ButtonText className={`text-[${fontColor}]`}>{title}</ButtonText>
        </UIButton>
    )
}
