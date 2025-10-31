import React from 'react'
import { Path, Svg, G, Defs, Rect, ClipPath } from 'react-native-svg'

const Withdrawal = ({ width = 16, height = 16, fill = '#000000' }) => {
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
          d="M12.9404 2.36035H16.4404V13.998H0V10.0918H1.62793V12.3711H14.8125V11.5166H14.8242V4.39453H14.8125V3.98828H1.62793V5.29004H0V0H12.9404V2.36035ZM5.94043 7.73145L3.90625 9.7666L3.0918 9.02051L3.70312 8.41016H0.0400391V7.05371H3.70312L3.0918 6.44336L3.90625 5.69727L5.94043 7.73145ZM1.62793 2.36035H11.3125V1.62793H1.62793V2.36035Z"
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

export default Withdrawal