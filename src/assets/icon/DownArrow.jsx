import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

const DownArrow = ({ size = 16, fill }) => {
  const fillColor = fill ? fill : useSelector((state) => state.user.theme === 'light' ? '#000' : '#fff')
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <Path
        d="M8.9088 0.480601L4.73607 5.88736C4.61599 6.03755 4.40585 6.03755 4.28577 5.88736L0.113042 0.480601C-0.0970957 0.210263 -0.00703676 0 0.323179 0H8.66864C8.99886 0 9.08891 0.210263 8.9088 0.480601Z"
        fill={fillColor}
      />
    </Svg>
  )
}

export default DownArrow