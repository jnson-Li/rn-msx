import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

const ScanIcon = ({ size = 16, fill }) => {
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
        d="M1.59961 13.333H4.7998V14.9336H0V10.1338H1.59961V13.333ZM14.9336 14.9336H10.1338V13.333H13.333V10.1338H14.9336V14.9336ZM13.334 8.26562H1.60059V6.66602H13.334V8.26562ZM4.7998 1.59961H1.59961V4.7998H0V0H4.7998V1.59961ZM14.9336 4.7998H13.333V1.59961H10.1338V0H14.9336V4.7998Z"
        fill={fillColor}
      />
    </Svg>
  )
}

export default ScanIcon