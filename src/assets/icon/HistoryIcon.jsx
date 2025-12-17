import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

const HistoryIcon = ({ size = 20, fill }) => {
  const fillColor = fill ? fill : useSelector((state) => state.user.theme === 'light' ? '#000' : '#fff')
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

export default HistoryIcon