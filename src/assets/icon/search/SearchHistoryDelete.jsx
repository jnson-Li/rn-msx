import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector, useDispatch } from 'react-redux'
const SearchHistoryDelete = ({ size = 16, fill }) => {
    const fillColor = fill
        ? fill
        : useSelector((state) => (state.user.theme === 'light' ? '#000' : '#fff'))
    return (
        <Svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <Path
                d="M15.3438 6.18164H20V7.63672H18.1816V20H5.81836V7.63672H4V6.18164H8.66113L9.85645 4H14.1719L15.3438 6.18164ZM7.27246 18.5459H16.7275V7.63672H7.27246V18.5459ZM11.2725 16H9.81836V9.81836H11.2725V16ZM14.1816 16H12.7275V9.81836H14.1816V16ZM10.3193 6.18164H13.6934L13.3027 5.4541H10.7178L10.3193 6.18164Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default SearchHistoryDelete
