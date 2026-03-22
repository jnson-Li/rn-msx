import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

const SpotIconInActive = ({ size = 18, fill }) => {
    const theme = useSelector((state) => state.user.theme)

    const fillColor = fill ?? (theme === 'light' ? '#AFAFAF' : 'rgba(255, 255, 255, 0.50)')
    const width = size

    return (
        <Svg width={width} height={size} viewBox="0 0 24 24" fill="none">
            <Path
                d="M3.00928 14.52L9.48296 21H3.00928V14.52ZM20.9917 9.48L14.518 3H20.9917V9.48ZM13.9906 6.48C13.1154 4.44 11.0894 3 8.72769 3C5.56278 3 3.00928 5.568 3.00928 8.724C3.00928 11.088 4.43588 13.116 6.48588 13.992C6.72565 9.96 9.96249 6.72 13.9906 6.48Z"
                fill={fillColor}
            />
            <Path
                d="M14.638 8.2793C11.1254 8.2793 8.28418 11.1233 8.28418 14.6393C8.28418 18.1553 11.1254 20.9993 14.638 20.9993C18.1505 20.9993 20.9918 18.1553 20.9918 14.6393C20.9918 11.1233 18.1505 8.2793 14.638 8.2793ZM14.638 17.5193L11.7608 14.6393L14.638 11.7593L17.5152 14.6393L14.638 17.5193Z"
                fill={fillColor}
            />
        </Svg>
    )
}

export default SpotIconInActive
