import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector, useDispatch } from 'react-redux'
const Share = ({ size = 24, fill }) => {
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
        d="M8.55566 0V1.55566H1.55566V12.4453H12.4453V5.44531H14V14.001H0V0H8.55566ZM14.001 3.88965H12.4453V2.64453L5.36719 9.80078L4.27832 8.63379L11.3564 1.55566H10.1123V0H14.001V3.88965Z"
        fill={fillColor}
      />
    </Svg>
  )
}

export default Share