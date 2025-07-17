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
