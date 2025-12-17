import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector, useDispatch } from 'react-redux'
const BackIcon = ({ size = 24, fill }) => {
  const fillColor = fill ? fill : useSelector((state) => state.user.theme === 'light' ? '#000' : '#fff')
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <Path
        d="M7.74161 8.43663e-07L9 1.30012L2.51519 8L9 14.6999L7.74319 16L-2.54292e-07 8L7.74161 8.43663e-07Z"
        fill={fillColor}
      />
    </Svg>
  )
}

export default BackIcon