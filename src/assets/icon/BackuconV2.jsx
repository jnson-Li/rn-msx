import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

const BackuconV2 = ({ size = 24, fill }) => {
  const fillColor = fill
    ? fill
    : useSelector((state) => (state.user.theme === 'light' ? '#000' : '#fff'))
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <Path
        d="M7.48371 10.9073H20.7848V13.0929H7.48371L13.3455 18.9546L11.8 20.5L3.29999 12.0001L11.8 3.5L13.3455 5.04545L7.48371 10.9073Z"
        fill={fillColor}
      />
    </Svg>
  )
}

export default BackuconV2
