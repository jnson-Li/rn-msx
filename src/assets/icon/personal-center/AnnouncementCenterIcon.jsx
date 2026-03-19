import React from 'react'
import { Svg, Path } from 'react-native-svg'
import { useSelector } from 'react-redux'

const AnnouncementCenterIcon = ({ width = 24, height = 24, fill }) => {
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
                d="M19.2656 6H23V23H1V6H4.73438L12 1.84863L19.2656 6ZM3 21H21V8H3V21ZM18.5 19H15V17H18.5V19ZM8.76465 6H15.2354L12 4.15137L8.76465 6Z"
                fill={fillColor}
                fillOpacity={0.9}
            />
        </Svg>
    )
}

export default AnnouncementCenterIcon

