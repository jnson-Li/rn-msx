import React from 'react'
import { View, Text, ScrollView } from 'react-native'
import TabView from '@/components/TabView'
import StepSelector from '@/components/StepSelector'
import Tooltip from '@/components/Tooltip'
import TradingViewChart from '@/views/tradingview/TradingViewChart'
import TradingViewWebView from '@/views/tradingview/TradingViewWebView'
export default function TestComponents() {
    return (
        <View style={{ flex: 1, paddingHorizontal: 20 }}>
            <Text style={{ color: 'red' }}>asda</Text>

            <TradingViewChart
                symbol="BINANCE:ETHUSDT"
                theme="dark"
                interval="1D"
                style={{ flex: 1 }}
            />
        </View>
    )
}
