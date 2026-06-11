import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

type CloseXIconProps = {
    size?: number
    fill?: string
    fillOpacity?: number
}

const CloseXIcon = ({ size = 16, fill, fillOpacity = 0.9 }: CloseXIconProps) => {
    const theme = useSelector((state: any) => state.user.theme)

    const fillColor = fill ?? (theme === 'light' ? '#000' : '#fff')

    return (
        <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
            <Path
                d="M11.5423 3.52864C11.8027 3.26829 12.2253 3.26829 12.4857 3.52864C12.7458 3.78901 12.7459 4.21172 12.4857 4.472L8.95051 8.00716L12.4857 11.5423C12.7457 11.8027 12.7459 12.2254 12.4857 12.4857C12.2254 12.7459 11.8027 12.7457 11.5423 12.4857L8.00715 8.95052L4.472 12.4857C4.2117 12.7458 3.78895 12.7458 3.52864 12.4857C3.26834 12.2254 3.26843 11.8027 3.52864 11.5423L7.06379 8.00716L3.52864 4.472C3.26829 4.21165 3.26829 3.78899 3.52864 3.52864C3.78899 3.26829 4.21165 3.26829 4.472 3.52864L8.00715 7.0638L11.5423 3.52864Z"
                fill={fillColor}
                fillOpacity={fillOpacity}
            />
        </Svg>
    )
}

export default CloseXIcon
