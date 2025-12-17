import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector, useDispatch } from 'react-redux'
const UnrealizedPnL = ({ size = 24, fill }) => {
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
        d="M7.49992 13.3339H5.83325V10.2255H7.49992V13.3339ZM10.8333 13.3339H9.16659V7.80469H10.8333V13.3339ZM14.1666 13.3339H12.4999V10.2255H14.1666V13.3339Z"
        fill={fillColor}
      />
      <Path
        d="M17.5 16.7452H2.5V3.22852H17.5V16.7452ZM4.16667 15.0785H15.8333V4.89518H4.16667V15.0785Z"
        fill={fillColor}
      />
    </Svg>
  )
}

export default UnrealizedPnL