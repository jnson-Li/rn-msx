import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

type CloseIconProps = {
    size?: number
    fill?: string
}

const LockIcon = ({ size = 16, fill }: CloseIconProps) => {
    const theme = useSelector((state: any) => state.user.theme)

    const fillColor = fill ?? (theme === 'light' ? '#D9D9D9' : 'rgba(255, 255, 255, 0.30)')

    return (
        <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
            <Path
                d="M5.83333 9.16662V5.83302C5.83333 4.72786 6.27232 3.66797 7.05372 2.8865C7.83512 2.10504 8.89493 1.66602 10 1.66602C11.1051 1.66602 12.1649 2.10504 12.9463 2.8865C13.7277 3.66797 14.1667 4.72786 14.1667 5.83302V9.16662M4.16667 9.16662H15.8333C16.7538 9.16662 17.5 9.91287 17.5 10.8334V16.6672C17.5 17.5878 16.7538 18.334 15.8333 18.334H4.16667C3.24619 18.334 2.5 17.5878 2.5 16.6672V10.8334C2.5 9.91287 3.24619 9.16662 4.16667 9.16662Z"
                stroke={fillColor}
                strokeWidth="2"
                strokeLinecap="round"
            />
        </Svg>
    )
}

export default LockIcon
