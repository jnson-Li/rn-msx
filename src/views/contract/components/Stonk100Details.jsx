import React, { useEffect, useState } from 'react'
import { View, Text, ScrollView } from 'react-native'
// import TradingViewWebView from '@/views/tradingview/TradingViewWebView'
import TradingView from '@/views/tradingview/index'
import { useSelector } from 'react-redux'
import { pubSub } from '@/views/contract/utils/pubsub'
export default function Stonk100Details({}) {
    const currentContract = useSelector((state) => state.contract.currentContract)
    const theme = useSelector((state) => state.user.theme)
    const [realTimeData, setRealTimeData] = useState(null)
    useEffect(() => {
        const unsubscribe = pubSub.subscribe('RealTimeData', (data) => {
            setRealTimeData(data)
            // console.log('RealTimeDataRef.current', RealTimeDataRef.current)
        })
        return () => {
            unsubscribe()
        }
    }, [])
    return (
        <View style={{ flex: 1 }} className="px-0">
            <TradingView
                symbol={String(currentContract.symbol)}
                theme={theme}
                wsData={realTimeData}
                style={{ flex: 1 }}
            />
        </View>
    )
}
