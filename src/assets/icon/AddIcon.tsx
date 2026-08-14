import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

type AddIconProps = {
    size?: number
    fill?: string
    strokeWidth?: number
}

const AddIcon = ({ size = 16, fill, strokeWidth = 2 }: AddIconProps) => {
    const theme = useSelector((state: any) => state.user.theme)

    const fillColor = fill ?? (theme === 'light' ? '#D9D9D9' : 'rgba(255, 255, 255, 0.30)')

    return (
        <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
            <Path
                d="M4.16602 10H15.834M10 4.16602V15.834"
                stroke={fillColor}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
            />
        </Svg>
    )
}

export default AddIcon
