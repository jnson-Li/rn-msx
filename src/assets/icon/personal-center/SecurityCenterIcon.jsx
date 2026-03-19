import React from 'react'
import { Svg, Path } from 'react-native-svg'
import { useSelector } from 'react-redux'

const SecurityCenterIcon = ({ width = 24, height = 24, fill }) => {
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
                d="M12.2451 1.06152L22 3.53027V17.7725L12 23.8438L2 17.7725V3.53027L11.7549 1.06152L12 1L12.2451 1.06152ZM4 5.08691V16.6475L12 21.5039L20 16.6475V5.08691L12 3.0625L4 5.08691ZM17.8291 9.75781L11.3574 15.8711L6.81348 11.5801L8.18652 10.126L11.3564 13.1201L16.4561 8.30469L17.8291 9.75781Z"
                fill={fillColor}
                fillOpacity={0.9}
            />
        </Svg>
    )
}

export default SecurityCenterIcon

