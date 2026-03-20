import React from 'react'
import { Svg, Path } from 'react-native-svg'
import { useSelector } from 'react-redux'

const PersonalTransferIcon = ({ width = 24, height = 24, fill }) => {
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
                d="M22.0371 19.875L19.6768 22.3418L18.3525 21.0742L19.0615 20.333H12.4385V18.5H20.7217L22.0371 19.875ZM23 13.1074H21.167V9.33398H2.83301V18.5H9.47949V20.333H1V2H23V13.1074ZM15.7314 14.5508L15.0225 15.292H21.6445V17.125H13.3613L12.0469 15.75L14.4062 13.2832L15.7314 14.5508ZM2.83301 7.5H21.167V3.83301H2.83301V7.5Z"
                fill={fillColor}
                fillOpacity={0.9}
            />
        </Svg>
    )
}

export default PersonalTransferIcon
