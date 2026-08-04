import React from 'react'
import { Path, Svg } from 'react-native-svg'
import { useSelector } from 'react-redux'
import { jsTheme } from '@/theme/jstheme'

type KeyIconProps = {
    stroke?: string
}

const KeyIcon = ({ stroke }: KeyIconProps) => {
    const theme = useSelector((state: { user: { theme: string } }) => state.user.theme)
    const palette = theme === 'dark' ? jsTheme.dark : jsTheme.light
    const strokeColor = stroke ?? palette.colorIcon

    return (
        <Svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <Path
                d="M10.3391 9.86933L10.4073 18.8009M10.2971 9.75604C8.97389 9.77849 7.74379 9.09019 7.07387 7.95242C6.40392 6.81468 6.39687 5.4019 7.05538 4.25049C7.71386 3.09906 8.93694 2.38556 10.2603 2.38086C12.2717 2.39514 13.8921 4.01908 13.9021 6.03075C13.9122 8.04241 12.3082 9.69947 10.2971 9.7551L10.2971 9.75604ZM10.3146 13.6533L7.4701 13.6825L7.48667 17.0013L10.3312 16.9721L10.3146 13.6533Z"
                stroke={strokeColor}
                strokeOpacity={0.5}
                strokeWidth={1.11454}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </Svg>
    )
}

export default KeyIcon
