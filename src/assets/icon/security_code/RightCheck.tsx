import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

type FavoriteCheckProps = {
    size?: number
    status?: boolean
}

const RightCheck = ({ size = 16, status }: FavoriteCheckProps) => {
    const theme = useSelector((state: any) => state.user.theme)

    const satisfyColor = theme === 'light' ? '#55B813' : '#BCFF2F'
    const noSatisfyColor = theme === 'light' ? '#AFAFAF' : 'rgba(255, 255, 255, 0.40)'

    return (
        <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
            <Path
                d="M8 1C11.866 1 15 4.13401 15 8C15 11.866 11.866 15 8 15C4.13401 15 1 11.866 1 8C1 4.13401 4.13401 1 8 1ZM7.30859 8.91504L5.53027 7.13672L4.46973 8.19727L7.35645 11.084L7.88574 10.5068L11.5527 6.50684L10.4473 5.49316L7.30859 8.91504Z"
                fill={status ? satisfyColor : noSatisfyColor}
            />
        </Svg>
    )
}

export default RightCheck
