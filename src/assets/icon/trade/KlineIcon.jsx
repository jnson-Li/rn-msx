import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector, useDispatch } from 'react-redux'
const HistoryIcon = ({ size = 22, fill }) => {
    const fillColor = fill
        ? fill
        : useSelector((state) => (state.user.theme === 'light' ? '#000' : '#fff'))
    return (
        <Svg
            width="16"
            height="18"
            viewBox="0 0 16 18"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <Path
                d="M4.2002 6.32422H6.40039V15.0801H4.2002V18H2.2002V15.0801H0V6.32422H2.2002V0H4.2002V6.32422ZM13.7998 18H11.7998V11.1895H13.7998V18ZM2 13.2559H4.40039V8.14844H2V13.2559ZM13.7998 2.43262H16V11.1885H9.59961V2.43262H11.7998V0H13.7998V2.43262ZM11.5996 9.36426H14V4.25684H11.5996V9.36426Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default HistoryIcon
