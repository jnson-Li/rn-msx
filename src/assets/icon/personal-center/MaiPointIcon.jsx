import React from 'react'
import { Svg, Path } from 'react-native-svg'
import { useSelector } from 'react-redux'

const MaiPointIcon = ({ width = 24, height = 24, fill }) => {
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
                d="M21 16H19V4H4V20H14.5V22H2V2H21V16ZM20.6572 18.8291L17.8281 21.6572L15 18.8291L17.8281 16L20.6572 18.8291ZM17 13H6V11H17V13ZM17 8H6V6H17V8Z"
                fill={fillColor}
                fillOpacity={0.9}
            />
        </Svg>
    )
}

export default MaiPointIcon

