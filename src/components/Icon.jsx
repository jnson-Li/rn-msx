import React from 'react'
import { Text } from 'react-native'

const Icon = ({ className = 'text-[--color-text]', style, icon, size = 14 }) => {
    return (
        <Text
            className={`iconfont ${className}`}
            style={{ fontFamily: 'iconfont', fontSize: size, includeFontPadding: false, ...style }}
        >
            {icon}
        </Text>
    )
}

export default Icon
