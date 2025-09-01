
import React, { useEffect, useState } from 'react'
import { View, Text, ScrollView } from 'react-native'
import TradingViewWebView from '@/views/tradingview/TradingViewWebView'
import {  useSelector } from 'react-redux'

export default function TradingViewChart() {
    const currentContract = useSelector((state) => state.contract.currentContract)   
     const theme = useSelector((state) => state.user.theme)
    return (
        <View style={{ flex: 1 }} className="px-0">
            <TradingViewWebView
                symbol={String(currentContract.symbol).split('.')[0]}
                sType={1}
                theme={theme}
                style={{ flex: 1 }}
            />
        </View>
    )
}


