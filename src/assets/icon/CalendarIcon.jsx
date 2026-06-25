import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'
const CalendarIcon = ({ size = 24, fill }) => {
    const fillColor = fill
        ? fill
        : useSelector((state) => (state.user.theme === 'light' ? '#000' : '#fff'))
    return (
        <Svg
            width={size}
            height={size}
            viewBox="0 0 16 16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <Path
                d="M12.6667 4.3335H3.33337V13.0002H12.6667V5.66669V4.3335Z"
                stroke={fillColor}
                stroke-opacity="0.9"
                stroke-width="1.33333"
            />
            <Path
                d="M5.6665 3.3335L5.66663 4.3335"
                stroke={fillColor}
                stroke-opacity="0.9"
                stroke-width="1.33333"
                stroke-linecap="square"
            />
            <Path
                d="M9.99988 3.3335L10 4.3335"
                stroke={fillColor}
                stroke-opacity="0.9"
                stroke-width="1.33333"
                stroke-linecap="square"
            />
            <Path
                d="M12 7H3.33337"
                stroke={fillColor}
                stroke-opacity="0.9"
                stroke-width="1.33333"
                stroke-linecap="square"
            />
        </Svg>
    )
}

export default CalendarIcon
