import React from 'react'
import { Path, Circle, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

type BiometricIconProps = {
    size?: number
    fill?: string
}

const BiometricIcon = ({ size = 32, fill }: BiometricIconProps) => {
    const strokeColor = fill
        ? fill
        : useSelector((state: { user: { theme: string } }) =>
              state.user.theme === 'light' ? '#000' : '#fff',
          )

    return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
            <Path
                d="M4 11V7a3 3 0 013-3h4"
                stroke={strokeColor}
                strokeWidth="1.5"
                strokeLinecap="round"
            />
            <Path
                d="M28 11V7a3 3 0 00-3-3h-4"
                stroke={strokeColor}
                strokeWidth="1.5"
                strokeLinecap="round"
            />
            <Path
                d="M4 21v4a3 3 0 003 3h4"
                stroke={strokeColor}
                strokeWidth="1.5"
                strokeLinecap="round"
            />
            <Path
                d="M28 21v4a3 3 0 01-3 3h-4"
                stroke={strokeColor}
                strokeWidth="1.5"
                strokeLinecap="round"
            />
            <Circle cx="16" cy="16" r="5" stroke={strokeColor} strokeWidth="1.5" />
            <Circle cx="16" cy="16" r="2" fill={strokeColor} />
        </Svg>
    )
}

export default BiometricIcon
