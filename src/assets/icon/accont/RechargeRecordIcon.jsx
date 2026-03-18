import React from 'react'
import { Svg, Path } from 'react-native-svg'
import { useSelector, useDispatch } from 'react-redux'

const RechargeRecordIcon = ({ width = 24, height = 24, fill }) => {
    const theme = useSelector((state) => state.user.theme)
    const fillColor = fill
        ? fill
        : useSelector((state) => (state.user.theme === 'light' ? '#000' : '#fff'))
    return (
        <Svg
            xmlns="http://www.w3.org/2000/svg"
            width={width}
            height={height}
            viewBox="0 0 24 24"
            fill="none"
        >
            <Path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M8.12601 1.7053C10.2768 0.895896 12.6269 0.780541 14.8467 1.37522L14.3731 3.14573C12.5231 2.65008 10.564 2.74653 8.77152 3.42112C6.97892 4.0958 5.4421 5.31489 4.37796 6.90744C3.31395 8.4999 2.77534 10.3858 2.83792 12.3C2.90059 14.2144 3.56156 16.0617 4.72757 17.5813C5.89349 19.1007 7.50623 20.2166 9.3389 20.7727C11.1717 21.3286 13.1336 21.2975 14.9473 20.6819C16.7609 20.0662 18.3366 18.8969 19.4522 17.3401C20.5677 15.7832 21.167 13.9155 21.167 12.0002H23.001C23.001 14.2986 22.2802 16.5392 20.9414 18.4074C19.6027 20.2757 17.7126 21.6784 15.5362 22.4172C13.3597 23.156 11.0061 23.1947 8.80667 22.5276C6.60728 21.8603 4.67166 20.5199 3.27249 18.6965C1.87363 16.8732 1.08113 14.6575 1.00589 12.3606C0.930699 10.0634 1.57667 7.79995 2.85355 5.88889C4.13051 3.97785 5.97491 2.51491 8.12601 1.7053ZM20.8994 4.39866L13.2979 12.0002H16.584V13.8342H10.167V7.41721H12.001V10.7033L19.6026 3.10178L20.8994 4.39866Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default RechargeRecordIcon
