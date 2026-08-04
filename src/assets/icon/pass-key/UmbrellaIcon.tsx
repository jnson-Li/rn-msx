import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

type UmbrellaIconProps = {
    size?: number
    fill?: string
}

const UmbrellaIcon = ({ size = 32, fill }: UmbrellaIconProps) => {
    const strokeColor = fill
        ? fill
        : useSelector((state: { user: { theme: string } }) =>
            state.user.theme === 'light' ? '#000' : '#fff',
        )

    return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
            <Path d="M16 3v2" stroke={strokeColor} strokeWidth="1.5" strokeLinecap="round" />
            <Path
                d="M5 16C5 10.477 10.477 5 16 5S27 10.477 27 16H5z"
                stroke={strokeColor}
                strokeWidth="1.5"
            />
            <Path
                d="M16 16v9a3 3 0 006 0"
                stroke={strokeColor}
                strokeWidth="1.5"
                strokeLinecap="round"
            />
        </Svg>
    )
}

export default UmbrellaIcon
