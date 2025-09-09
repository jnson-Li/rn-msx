import React from 'react'
import { View, Text, ScrollView } from 'react-native'
import TabView from '@/components/TabView'
import StepSelector from '@/components/StepSelector'
import Tooltip from '@/components/Tooltip'

// import TradingViewWebView from '@/views/tradingview/TradingViewWebView'
import TradingViewWebView from '@/views/tradingview/index'
export default function TestComponents() {
    return (
        <View style={{ flex: 1, }} className="bg-[--bg-color]">
 
            <TradingViewWebView
                symbol="QNTM"
                sType={1}
                style={{ flex: 1 }}
            />
        </View>
    )
}
