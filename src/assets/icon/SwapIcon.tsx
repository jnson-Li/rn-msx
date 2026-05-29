import React from 'react'
import { Svg, Path } from 'react-native-svg'
import { useSelector } from 'react-redux'
import { jsTheme } from '@/theme/jstheme'

export type SwapIconProps = {
    size?: number
    stroke?: string
}

/** 双向交换箭头图标（16×16，描边随主题） */
export default function SwapIcon({ size = 16, stroke }: SwapIconProps) {
    const theme = useSelector((state: { user: { theme: string } }) => state.user.theme)
    const palette = theme === 'dark' ? jsTheme.dark : jsTheme.light
    const strokeColor = stroke ?? palette.colorText

    return (
        <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
            <Path d="M4.73205 4L3 6.99999H14.5" stroke={strokeColor} />
            <Path d="M11.5775 13L13.3096 10L1.5 10" stroke={strokeColor} />
        </Svg>
    )
}
