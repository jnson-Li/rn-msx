import React from 'react'
import { Circle, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

type CloseIconProps = {
    size?: number
    fill?: string
}

const ModifyIcon = ({ size = 16, fill }: CloseIconProps) => {
    const theme = useSelector((state: any) => state.user.theme)

    const fillColor = fill ?? (theme === 'light' ? '#D9D9D9' : 'rgba(255, 255, 255, 0.30)')

    return (
        <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
            <Circle cx="8" cy="8" r="11.5" fill={fillColor} stroke="#EEEEEE" />
        </Svg>
    )
}

export default ModifyIcon
