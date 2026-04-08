import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector, useDispatch } from 'react-redux'
const HistoryIcon = ({ size = 16, fill }) => {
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
                fillRule="evenodd"
                clipRule="evenodd"
                d="M8 0C12.4183 0 16 3.58172 16 8C16 12.4183 12.4183 16 8 16C3.58172 16 0 12.4183 0 8C0 3.58172 3.58172 0 8 0ZM7.74952 9.35063C7.6742 9.43105 7.54803 9.4354 7.46734 9.36036L4.82717 6.90482C4.74627 6.82957 4.61967 6.83418 4.54446 6.91512L3.45542 8.08696C3.38025 8.16785 3.38486 8.29435 3.46571 8.36955L7.56499 12.1826C7.64568 12.2577 7.77186 12.2533 7.84719 12.1729L13.541 6.09325C13.6165 6.01263 13.6124 5.88606 13.5317 5.81055L12.3637 4.71677C12.2831 4.64128 12.1566 4.64542 12.0811 4.72604L7.74952 9.35063Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default HistoryIcon
