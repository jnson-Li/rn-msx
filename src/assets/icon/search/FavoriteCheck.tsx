import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

const FavoriteCheck = ({ size = 18, fill }: { size?: number; fill?: string }) => {
    const theme = useSelector((state: any) => state.user.theme)

    const fillColor = fill ?? (theme === 'light' ? '#000' : 'rgba(255, 255, 255, 0.90)')

    return (
       

      <Svg
            width={size}
            height={size}
            viewBox="0 0 19 18"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <Path
                d="M12.6349 5.52335L18.86 6.87665L14.6166 11.6428L15.2581 18.0027L9.43 15.4249L3.60191 18.0027L4.24338 11.6428L0 6.87665L6.22507 5.52335L9.43 0L12.6349 5.52335Z"
                fill="#EC980E"
            />
        </Svg>
    )
}

export default FavoriteCheck
