import React, { useEffect, useState } from 'react'
import { View, Text, ScrollView } from 'react-native'
// import TradingViewWebView from '@/views/tradingview/TradingViewWebView'
// import TradingView from '@/views/tradingview/index'
import { pubSub } from '@/views/contract/utils/pubsub'
import { KLinePage } from '../../KLine'
import { setGoodsRWA } from '@/store/slices/homeslices'
import { useSelector, useDispatch } from 'react-redux'

export default function Stonk100Details({}) {
    const dispatch = useDispatch()

    const currentContract = useSelector((state) => state.contract.currentContract)
    const theme = useSelector((state) => state.user.theme)
    const [realTimeData, setRealTimeData] = useState(null)
    useEffect(() => {
        const unsubscribe = pubSub.subscribe('RealTimeData', (data) => {
            dispatch(setGoodsRWA(data))
            // console.log('RealTimeDataRef.current', RealTimeDataRef.current)
        })
        return () => {
            unsubscribe()
        }
    }, [])
    return (
        <View style={{ flex: 1 }}>
            {/* <TradingView
                symbol={currentContract}
                theme={theme}
                wsData={realTimeData}
                style={{ flex: 1 }}
            /> */}
            <KLinePage symbol={currentContract.symbol} type={currentContract.type} />
        </View>
    )
}
