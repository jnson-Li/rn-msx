import React from 'react'
import { Svg, Path } from 'react-native-svg'
import { useSelector } from 'react-redux'

const SelectIcon = ({ size = 24, fill }) => {
  const fillColor = fill ? fill : useSelector((state) => state.user.theme === 'light' ? '#000' : '#fff')

  return (
    <Svg
      width={size}
      height={(size * 10) / 15}
      viewBox="0 0 15 10"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <Path
        d="M13.7812 0L5.8125 7.72727L1.21875 3.18182L0 4.36364L4.59375 8.81818L5.8125 10L15 1.18182L13.7812 0Z"
        fill={fillColor}
      />
    </Svg>
  )
}

export default SelectIcon
