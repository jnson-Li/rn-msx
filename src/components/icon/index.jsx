import React from 'react'
import { Text } from 'react-native'

const Icon = ({ className, style, icon, size = 14, color = 'currentColor' }) => {
    return (
        <Text
            className={`iconfont ${className} text-[${color}]`}
            style={{ fontFamily: 'iconfont', fontSize: size, ...style }}
        >
            {icon}
        </Text>
    )
}

export default Icon
