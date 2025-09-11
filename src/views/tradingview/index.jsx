import React, { use, useState,useMemo } from 'react'
import { View, Text, ScrollView } from 'react-native'
import TradingViewWebView from '@/views/tradingview/TradingViewWebView'
import { setResolution } from '@/store/slices/contractslices'

import { useDispatch, useSelector } from 'react-redux'
export default function TradingView(props) {
  const { symbol, sType, theme,wsData } = props
  const dispatch = useDispatch()
  const [interval, setInterval] = useState(useSelector((state) => state.contract.resolution))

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
      wsData={wsData}
      onChangeInterval={onChangeInterval}
      style={{ flex: 1 }}
    />
  ), [symbol, sType, wsData, theme])

  return <View>{tradingView}</View>
}
