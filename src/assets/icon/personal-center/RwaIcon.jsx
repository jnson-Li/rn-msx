import React from 'react'
import { Svg, Path } from 'react-native-svg'
import { useSelector } from 'react-redux'

const RwaIcon = ({ width = 24, height = 24, fill }) => {
    const fillColor = fill
        ? fill
        : useSelector((state) => (state.user.theme === 'light' ? '#000' : '#fff'))

    return (
        <Svg
            xmlns="http://www.w3.org/2000/svg"
            width={width}
            height={height}
            viewBox="0 0 24 24"
            fill="none"
        >
            <Path
                d="M21 22H2V2H21V22ZM4 20H19V4H4V20ZM12 16H6V14H12V16ZM12 12H6V10H12V12ZM17 8H6V6H17V8Z"
                fill={fillColor}
                fillOpacity={0.9}
            />
        </Svg>
    )
}

export default RwaIcon

