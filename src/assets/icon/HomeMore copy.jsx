import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector, useDispatch } from 'react-redux'

const HomeMore = ({ borderColor, fillColor, size = 18 }) => {
    const theme = useSelector((state) => state.user.theme)

    return (
        <Svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <Path
                d="M8.1 4.5H21V7H8.1V4.5ZM3 4.5H5.6V7H3V4.5ZM3 10.7H5.6V13.2H3V10.7ZM3 17H5.6V19.5H3V17ZM8.1 17H21V19.5H8.1V17ZM8.1 10.7H21V13.2H8.1V10.7Z"
                fill={theme === 'light' ? '#000' : '#fff'}
            />
        </Svg>
    )
}

export default HomeMore
