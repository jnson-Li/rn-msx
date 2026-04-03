import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

type FavoriteUnCheckProps = {
    size?: number
    fill?: string
}

const FavoriteUnCheck = ({ size = 16 }: FavoriteUnCheckProps) => {
    const theme = useSelector((state: any) => state.user.theme)

    const fillColor = theme === 'light' ? '#000' : 'rgba(255, 255, 255, 0.90)'

    return (
        <Svg
            width="19"
            height="18"
            viewBox="0 0 19 18"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <Path
                d="M12.633 5.52252L18.8571 6.87561L14.6144 11.641L15.2558 18L9.42857 15.4226L3.60136 18L4.24274 11.641L0 6.87561L6.22413 5.52252L9.42857 0L12.633 5.52252ZM7.28502 6.98898L3.12215 7.89266L5.96032 11.0815L5.53113 15.3335L9.42857 13.6103L13.3252 15.3335L12.8968 11.0815L15.7342 7.89266L11.5721 6.98898L9.42857 3.29489L7.28502 6.98898Z"
                fill={fillColor}
                fillOpacity="0.9"
            />
        </Svg>
    )
}

export default FavoriteUnCheck
