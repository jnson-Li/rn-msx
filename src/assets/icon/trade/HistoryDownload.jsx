import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector, useDispatch } from 'react-redux'
const HistoryDownload = ({ size = 22, fill }) => {
    const fillColor = fill
        ? fill
        : useSelector((state) => (state.user.theme === 'light' ? '#000' : '#fff'))
    return (
        <Svg
            xmlns="http://www.w3.org/2000/svg"
            width="22"
            height="19"
            viewBox="0 0 22 19"
            fill="none"
        >
            <Path
                d="M18 14.5771L20.291 12.2773L21.709 13.6875L18 17.4131V17.5H17.9141L17.709 17.7061L17 18.418L16.291 17.7061L16.0859 17.5H16V17.4131L12.291 13.6875L13.709 12.2773L16 14.5771V9H18V14.5771ZM18 5.5H16V2H2V16H10.5V18H0V0H18V5.5ZM10.5 12H4.5V10H10.5V12ZM13.5 7H4.5V5H13.5V7Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default HistoryDownload
