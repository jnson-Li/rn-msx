import React from 'react'
import { Path, Rect, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

type MultiDeviceIconProps = {
    size?: number
    fill?: string
}

const MultiDeviceIcon = ({ size = 32, fill }: MultiDeviceIconProps) => {
    const strokeColor = fill
        ? fill
        : useSelector((state: { user: { theme: string } }) =>
              state.user.theme === 'light' ? '#000' : '#fff',
          )

    return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
            <Rect x="1" y="7" width="18" height="13" rx="2" stroke={strokeColor} strokeWidth="1.5" />
            <Path
                d="M19 11h9a2 2 0 012 2v8a2 2 0 01-2 2h-9"
                stroke={strokeColor}
                strokeWidth="1.5"
            />
            <Path d="M5 24h10" stroke={strokeColor} strokeWidth="1.5" strokeLinecap="round" />
            <Path d="M25 24v-2" stroke={strokeColor} strokeWidth="1.5" strokeLinecap="round" />
        </Svg>
    )
}

export default MultiDeviceIcon
