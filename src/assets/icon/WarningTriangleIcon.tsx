import React from 'react'
import { Path, Svg } from 'react-native-svg'

const WarningTriangleIcon = ({ size = 28 }: { size?: number }) => {
    return (
        <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
            <Path
                d="M25.3518 20.9996L16.0185 4.66628C15.815 4.30718 15.5199 4.0085 15.1632 3.80069C14.8066 3.59289 14.4012 3.4834 13.9885 3.4834C13.5757 3.4834 13.1704 3.59289 12.8138 3.80069C12.4571 4.0085 12.162 4.30718 11.9585 4.66628L2.62516 20.9996C2.41946 21.3559 2.31159 21.7602 2.31251 22.1715C2.31342 22.5829 2.42307 22.9867 2.63035 23.3421C2.83763 23.6974 3.13517 23.9916 3.49281 24.1949C3.85045 24.3982 4.25547 24.5033 4.66683 24.4996H23.3335C23.7429 24.4992 24.1449 24.3911 24.4993 24.1861C24.8537 23.9811 25.1479 23.6866 25.3524 23.3319C25.5569 22.9773 25.6645 22.5751 25.6644 22.1657C25.6643 21.7563 25.5565 21.3541 25.3518 20.9996Z"
                stroke="#F0B100"
                strokeWidth={2.33333}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <Path
                d="M14 10.5V15.1667"
                stroke="#F0B100"
                strokeWidth={2.33333}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <Path
                d="M14 19.833H14.0117"
                stroke="#F0B100"
                strokeWidth={2.33333}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </Svg>
    )
}

export default WarningTriangleIcon
