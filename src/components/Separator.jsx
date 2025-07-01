import React from 'react'
import { View } from 'react-native'
const Separator = ({ className = 'my-4' }) => {
    return <View className={`border-b border-[--color-background-primary100] ${className}`}></View>
}

export default Separator
