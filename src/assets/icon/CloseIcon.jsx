import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

const CloseIcon = ({ size = 16, fill }) => {
  const fillColor = fill ? fill : useSelector((state) => state.user.theme === 'light' ? '#D9D9D9' : '#fff')
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <Path
        d="M8 16C5.87827 16 3.84344 15.1571 2.34315 13.6569C0.842855 12.1566 0 10.1217 0 8C0 5.87827 0.842855 3.84344 2.34315 2.34315C3.84344 0.842855 5.87827 0 8 0C10.1217 0 12.1566 0.842855 13.6569 2.34315C15.1571 3.84344 16 5.87827 16 8C16 10.1217 15.1571 12.1566 13.6569 13.6569C12.1566 15.1571 10.1217 16 8 16ZM6.828 7.96L4 10.788L5.131 11.92L7.96 9.09L10.788 11.919L11.92 10.787L9.09 7.96L11.92 5.13L10.788 4L7.96 6.828L5.13 4L4 5.131L6.828 7.96Z"
        fill={fillColor}
      />
    </Svg>
  )
}

export default CloseIcon