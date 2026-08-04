import React from 'react'
import { Svg, Path } from 'react-native-svg'
import { useSelector, useDispatch } from 'react-redux'

const PhoneIcon = ({ width = 20, height = 20, fill }) => {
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
                d="M5.83366 3.33073V16.6641H14.167V3.33073H5.83366ZM5.00033 1.66406H15.0003C15.4606 1.66406 15.8337 2.03716 15.8337 2.4974V17.4974C15.8337 17.9576 15.4606 18.3307 15.0003 18.3307H5.00033C4.54009 18.3307 4.16699 17.9576 4.16699 17.4974V2.4974C4.16699 2.03716 4.54009 1.66406 5.00033 1.66406ZM10.0003 14.1641C10.4606 14.1641 10.8337 14.5371 10.8337 14.9974C10.8337 15.4576 10.4606 15.8307 10.0003 15.8307C9.54008 15.8307 9.16699 15.4576 9.16699 14.9974C9.16699 14.5371 9.54008 14.1641 10.0003 14.1641Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default PhoneIcon
