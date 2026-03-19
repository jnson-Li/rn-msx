import React from 'react'
import { Svg, Path } from 'react-native-svg'
import { useSelector } from 'react-redux'

const CheckVersionIcon = ({ width = 24, height = 24, fill }) => {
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
                d="M22 5.92578V17.7764L12 23.7012L2 17.7764V5.92578L12 0L22 5.92578ZM4.09961 7.16895V16.5312L12 21.2119L19.9004 16.5312V7.16895L12 2.48828L4.09961 7.16895ZM17.9668 8.97949L13.0498 12.3076V17.7764H10.9502V12.29L6.29199 8.96387L7.49121 7.19629L12.0146 10.4277L16.8105 7.18066L17.9668 8.97949Z"
                fill={fillColor}
                fillOpacity={0.9}
            />
        </Svg>
    )
}

export default CheckVersionIcon

