import React from 'react'
import { Path, Svg, Rect, Circle } from 'react-native-svg'

const SuccessIcon = ({ themeType }) => {
    return (
        <Svg
            width="22"
            height="22"
            viewBox="0 0 22 22"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <Circle cx="11.0001" cy="10.9989" r="8.99888" fill="#3B8356" />
            <Rect
                width="6.30816"
                height="1.34694"
                rx="0.336735"
                transform="matrix(0.707107 0.707107 0.707107 -0.707107 5.82951 10.5781)"
                fill="white"
            />
            <Rect
                width="8.62244"
                height="1.34694"
                rx="0.336735"
                transform="matrix(0.707107 -0.707107 -0.707107 -0.707107 10.2907 15.0391)"
                fill="white"
            />
        </Svg>
    )
}

export default SuccessIcon
