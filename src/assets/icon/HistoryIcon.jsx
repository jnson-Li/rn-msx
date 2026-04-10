import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

const HistoryIcon = ({ size = 20, fill }) => {
    const fillColor = fill
        ? fill
        : useSelector((state) => (state.user.theme === 'light' ? '#000' : '#fff'))
    return (
        <Svg
            width={size}
            height={size}
            viewBox="0 0 18 18"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <Path
                d="M5.30469 1.12012H10.5654V0H12.5654V1.12012H15.8701V18H0V1.12012H3.30469V0H5.30469V1.12012ZM2 16H13.8701V3.12012H2V16ZM10.1504 10.7754H4.37012V8.77539H10.1504V10.7754ZM11.6299 7.11914H4.37012V5.11914H11.6299V7.11914Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export const HistoryIcon2 = ({ size = 19, fill = 'black' }) => {
    return (
        <Svg
            width={size}
            height={size}
            viewBox="0 0 19 22"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <Path
                d="M12.4844 1.32324L6.26758 1.32324L6.26758 1.09159e-06L3.9043 1.29819e-06L3.9043 1.32324L-0.00195301 1.32324L-0.00195127 21.2725L18.7539 21.2725L18.7539 1.32324L14.8477 1.32324L14.8477 3.41495e-07L12.4844 5.481e-07L12.4844 1.32324ZM16.3906 18.9092L2.36231 18.9092L2.36231 3.6875L16.3906 3.6875L16.3906 18.9092ZM8.15234 11.3779L14.4131 11.3779L14.4131 9.21094L8.15234 9.21094L8.15234 11.3779ZM6.54883 7.41699L14.4131 7.41699L14.4131 5.25L6.54883 5.25L6.54883 7.41699Z"
                fill={fill}
            />
        </Svg>
    )
}

export default HistoryIcon
