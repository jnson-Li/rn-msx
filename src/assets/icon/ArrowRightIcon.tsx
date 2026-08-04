import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'
import { jsTheme } from '@/theme/jstheme'

type ArrowRightIconProps = {
    fill?: string
    size?: number
}

const ArrowRightIcon = ({ fill, size = 16 }: ArrowRightIconProps) => {
    const theme = useSelector((state: { user: { theme: string } }) => state.user.theme)
    const palette = theme === 'dark' ? jsTheme.dark : jsTheme.light
    // colorIconSubtle 已内置明暗色：深色为 rgba(255,255,255,0.5)，浅色为 #8d8d8d
    const fillColor = fill ?? palette.colorIconSubtle

    return (
        <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
            <Path
                d="M4.97461 3.87507L9.2653 7.99971L4.97461 12.1249L5.77415 13L6.20134 12.59L10.9746 7.99971L5.77415 3L4.97461 3.87507Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default ArrowRightIcon
