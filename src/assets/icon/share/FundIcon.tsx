import React from 'react'
import { Circle, Svg, Path } from 'react-native-svg'
import { useSelector } from 'react-redux'

type CloseIconProps = {
    size?: number
    fill?: string
}

const FundIcon = ({ size = 20, fill }: CloseIconProps) => {
    const fillColor = fill
        ? fill
        : useSelector((state) => (state.user.theme === 'light' ? '#000' : '#fff'))

    return (
        <Svg width={16} height={17} viewBox="0 0 16 17" fill="none">
            <Path
                d="M14.45 17H0.85C0.380562 17 0 16.6195 0 16.15V0.85C0 0.380562 0.380562 0 0.85 0H14.45C14.9195 0 15.3 0.380562 15.3 0.85V16.15C15.3 16.6195 14.9195 17 14.45 17ZM13.6 15.3V1.7H1.7V15.3H13.6ZM4.25 4.25H11.05V5.95H4.25V4.25ZM4.25 7.65H11.05V9.35H4.25V7.65ZM4.25 11.05H8.5V12.75H4.25V11.05Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default FundIcon
