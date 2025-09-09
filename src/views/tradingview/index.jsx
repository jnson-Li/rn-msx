import React, { use, useState,useMemo } from 'react'
import { View, Text, ScrollView } from 'react-native'
import TradingViewWebView from '@/views/tradingview/TradingViewWebView'
import { setResolution } from '@/store/slices/contractslices'
import { useTradingData } from '@/hooks/useTradingData'
import { useDispatch, useSelector } from 'react-redux'
export default function TradingView(props) {
  const { symbol, sType, theme } = props
  const dispatch = useDispatch()
  const [interval, setInterval] = useState(useSelector((state) => state.contract.resolution))
  const { data } = useTradingData(symbol, sType, interval)

  const onChangeInterval = (newInterval) => {
    setInterval(newInterval)
    dispatch(setResolution(newInterval))
  }

  const tradingView = useMemo(() => (
    <TradingViewWebView
      key={symbol}
      symbol={symbol}
      sType={sType}
      theme={theme}
      wsData={data}
      onChangeInterval={onChangeInterval}
      style={{ flex: 1 }}
    />
  ), [symbol, sType, data, theme])

  return <View>{tradingView}</View>
}
