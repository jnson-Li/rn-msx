import React from 'react'
import { Svg, Path } from 'react-native-svg'
import { useSelector, useDispatch } from 'react-redux'

const WebIcon = ({ width = 20, height = 20, fill }) => {
    const theme = useSelector((state) => state.user.theme)
    const fillColor = fill
        ? fill
        : useSelector((state) => (state.user.theme === 'light' ? '#000' : '#fff'))
    return (
        <Svg
            width={width}
            height={height}
            viewBox="0 0 20 20"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <Path
                d="M3.33366 13.3333H16.667V4.16667H3.33366V13.3333ZM10.8337 15V16.6667H14.167V18.3333H5.83366V16.6667H9.16699V15H2.49349C2.03703 15 1.66699 14.6259 1.66699 14.1604V3.33957C1.66699 2.87589 2.04642 2.5 2.49349 2.5H17.5072C17.9637 2.5 18.3337 2.8741 18.3337 3.33957V14.1604C18.3337 14.6241 17.9542 15 17.5072 15H10.8337Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default WebIcon
