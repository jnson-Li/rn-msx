import React from 'react'
import { ViewStyle, requireNativeComponent } from 'react-native'
import { requireNativeViewManager } from 'expo-modules-core'

const NativeTradingView = requireNativeComponent('TradingViewChart')

export default function TradingViewChart({ props }) {
    return <NativeTradingView {...props} />
}
