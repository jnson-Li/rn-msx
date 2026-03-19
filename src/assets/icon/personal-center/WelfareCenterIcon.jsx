import React from 'react'
import { Svg, Path } from 'react-native-svg'
import { useSelector } from 'react-redux'

const WelfareCenterIcon = ({ width = 24, height = 24, stroke }) => {
    const strokeColor = stroke
        ? stroke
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
                d="M20.5 22V10H3.50003V22H20.5Z"
                stroke={strokeColor}
                strokeOpacity={0.9}
                strokeWidth={1.71429}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <Path
                d="M12 22V10"
                stroke={strokeColor}
                strokeOpacity={0.9}
                strokeWidth={1.71429}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <Path
                d="M20.5 22H3.50003"
                stroke={strokeColor}
                strokeOpacity={0.9}
                strokeWidth={1.71429}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <Path
                d="M22 6H2.00003V10H22V6Z"
                stroke={strokeColor}
                strokeOpacity={0.9}
                strokeWidth={1.71429}
                strokeLinejoin="round"
            />
            <Path
                d="M8.00003 2L12 6L16 2"
                stroke={strokeColor}
                strokeOpacity={0.9}
                strokeWidth={1.71429}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </Svg>
    )
}

export default WelfareCenterIcon

