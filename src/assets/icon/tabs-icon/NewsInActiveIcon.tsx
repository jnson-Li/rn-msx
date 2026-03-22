import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'

type FavoriteCheckProps = {
    size?: number
    fill?: string
}

const NewsInActiveIcon = ({ size = 22, fill }: FavoriteCheckProps) => {
    const theme = useSelector((state: any) => state.user.theme)

    const fillColor = fill ?? (theme === 'light' ? '#AFAFAF' : 'rgba(255, 255, 255, 0.50)')
    const width = size

    return (
        <Svg width={width} height={size} viewBox="0 0 1024 1024" fill="none">
            <Path
                d="M959.552 256h-64v576H575.744a64 64 0 0 0 64 64h319.808a64 64 0 0 0 64-64V320a64 64 0 0 0-64-64z"
                fill={fillColor}
            ></Path>
            <Path
                d="M767.616 128H64a64 64 0 0 0-64 64v640a64 64 0 0 0 64 64h703.616a64 64 0 0 0 64-64V192a64 64 0 0 0-64-64zM128 288h255.872v192H128v-192z m511.744 448H128v-64h511.744v64z m0-128H128v-64h511.744v64z m0-128H447.808v-64h191.872v64z m0-128H447.808v-64h191.872v64z"
                fill={fillColor}
            ></Path>
        </Svg>
    )
}

export default NewsInActiveIcon
