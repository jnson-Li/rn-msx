
import React, { useEffect, useState } from 'react'
import { View, Text, ScrollView } from 'react-native'
// import TradingViewWebView from '@/views/tradingview/TradingViewWebView'
import TradingView from '@/views/tradingview/index'
import { useSelector } from 'react-redux'
export default function Stonk100Details() {
    const currentContract = useSelector((state) => state.contract.currentContract)   
    const theme = useSelector((state) => state.user.theme)
    console.log('currentContract',currentContract.symbol,currentContract.type);
    
    return (
        <View style={{ flex: 1 }} className="px-0">
            <TradingView
                symbol={String(currentContract.symbol)}
                sType={currentContract.type}
                theme={theme}
                style={{ flex: 1 }}
            />
        </View>
    )
}


