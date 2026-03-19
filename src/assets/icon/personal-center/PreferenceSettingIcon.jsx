import React from 'react'
import { Svg, Path } from 'react-native-svg'
import { useSelector } from 'react-redux'

const PreferenceSettingIcon = ({ width = 24, height = 24, fill }) => {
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
                d="M23 11.959L17.2607 21.959H6.73926L1 11.959L6.73926 1.95898H17.2607L23 11.959ZM3.23242 11.959L7.81934 19.9512H16.1797L20.7666 11.959L16.1797 3.9668H7.81934L3.23242 11.959ZM12 8C14.2091 8 16 9.79086 16 12C16 14.2091 14.2091 16 12 16C9.79086 16 8 14.2091 8 12C8 9.79086 9.79086 8 12 8ZM12 10C10.8954 10 10 10.8954 10 12C10 13.1046 10.8954 14 12 14C13.1046 14 14 13.1046 14 12C14 10.8954 13.1046 10 12 10Z"
                fill={fillColor}
                fillOpacity={0.9}
            />
        </Svg>
    )
}

export default PreferenceSettingIcon

