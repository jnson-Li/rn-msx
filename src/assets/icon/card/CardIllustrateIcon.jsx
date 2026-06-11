import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'
const CardIllustrateIcon = ({ size = 24, fill }) => {
    const fillColor = fill
        ? fill
        : useSelector((state) => (state.user.theme === 'light' ? '#000' : '#fff'))
    return (
        <Svg
            width={size}
            height={size}
            viewBox="0 0 20 20"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <Path
                d="M2.08301 7.5H4.58301"
                stroke={fillColor}
                strokeWidth="1.66667"
                strokeLinejoin="round"
            />
            <Path
                d="M4.58301 3.3335H16.2497V16.6668H4.58301V3.3335Z"
                stroke={fillColor}
                strokeWidth="1.66667"
                strokeLinejoin="round"
            />
            <Path
                d="M10.4167 12.5003V14.167M10.4167 11.7427V10.6821C10.4167 10.2219 10.8109 9.86683 11.2184 9.65298C11.734 9.38245 12.0833 8.85912 12.0833 8.2579C12.0833 7.37927 11.3371 6.66699 10.4167 6.66699C9.49619 6.66699 8.75 7.37927 8.75 8.2579"
                stroke={fillColor}
                strokeWidth="1.66667"
            />
            <Path
                d="M2.08301 12.5H4.58301"
                stroke={fillColor}
                strokeWidth="1.66667"
                strokeLinejoin="round"
            />
        </Svg>
    )
}

export default CardIllustrateIcon
