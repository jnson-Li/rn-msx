import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector, useDispatch } from 'react-redux'

const SortIcon = ({ themeType }) => {
    const theme = useSelector((state) => state.user.theme)

    return (
        <Svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <Path
                d="M10.8008 6.44141L8.1172 3.07812C8.08595 3.04688 8.04689 3.03125 8.00001 3.03125C7.95314 3.03125 7.91408 3.04688 7.88283 3.07812L5.19923 6.44141C5.16017 6.49609 5.15431 6.55078 5.18165 6.60547C5.209 6.66016 5.25392 6.6875 5.31642 6.6875H10.6836C10.7461 6.6875 10.791 6.66016 10.8184 6.60547C10.8457 6.55078 10.8399 6.49609 10.8008 6.44141Z"
                fill={
                    themeType == 'light-content' ? (theme == 'dark' ? '#fff' : 'black') : '#AFAFAF'
                }
            />
            <Path
                d="M10.8008 9.55859L8.1172 12.9219C8.08595 12.9531 8.04689 12.9688 8.00001 12.9688C7.95314 12.9688 7.91408 12.9531 7.88283 12.9219L5.19923 9.55859C5.16017 9.50391 5.15431 9.44922 5.18165 9.39453C5.209 9.33984 5.25392 9.3125 5.31642 9.3125H10.6836C10.7461 9.3125 10.791 9.33984 10.8184 9.39453C10.8457 9.44922 10.8399 9.50391 10.8008 9.55859Z"
                fill={
                    themeType == 'dark-content' ? (theme == 'dark' ? '#fff' : 'black') : '#AFAFAF'
                }
            />
        </Svg>
    )
}

export default SortIcon
