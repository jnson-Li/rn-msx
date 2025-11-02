import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector, useDispatch } from 'react-redux'
// 钱包余额
const WalletBalance = ({ size = 24, fill }) => {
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
        d="M15.3792 13.0074H10V10.5449H15.3792V13.0074Z"
        fill={fillColor}
      />
      <Path
        d="M1.9834 3.60352V16.3952H18.0167V3.60352H1.9834ZM16.3501 5.27018V7.15352H3.65007V5.27018H16.3501ZM3.65007 14.7285V8.82018H16.3501V14.7285H3.65007Z"
        fill={fillColor}
      />
    </Svg>
  )
}

export default WalletBalance