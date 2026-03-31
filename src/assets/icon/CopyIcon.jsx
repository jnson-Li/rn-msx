import React from 'react'
import { Path, Rect, Svg } from 'react-native-svg'

const CopyIcon = ({ size = 16, fill = '#626262' }) => {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <Path
        d="M12.916 12.916H5.47852V10.4375H6.64551V11.749H11.749V6.64551H10.4365V5.47852H12.916V12.916Z"
        fill={fill}
      />
      <Rect
        x={3.58333}
        y={3.58333}
        width={6.27083}
        height={6.27083}
        fill="none"
        stroke={fill}
        strokeWidth={1.16667}
      />
    </Svg>
  )
}

export default CopyIcon
