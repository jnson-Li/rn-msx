import React from 'react'
import { Path, Svg, G, Defs, Rect, ClipPath } from 'react-native-svg'

const Recharge = ({ width = 16, height = 16, fill = '#FFFFFF' }) => {
  return (
    <Svg
      width={width}
      height={height}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <G clipPath="url(#clip0_16757_7014)">
        <Path
          d="M15.999 4.18652H14.3359V1.66309H1.66309V11.1016H14.3359V8.57715H15.999V12.7646H0V0H15.999V4.18652ZM11.3926 5.55176H15.999V7.21484H8.45312L11.3926 4.0957V5.55176Z"
          fill={fill}
        />
      </G>
      <Defs>
        <ClipPath id="clip0_16757_7014">
          <Rect width="16" height="16" fill="white" />
        </ClipPath>
      </Defs>
    </Svg>
  )
}

export default Recharge