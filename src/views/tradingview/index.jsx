import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react'
import { View, ActivityIndicator } from 'react-native'
import TradingViewWebView from '@/views/tradingview/TradingViewWebView'
import { setResolution } from '@/store/slices/contractslices'
import { getStockContractDetailBySymbol } from '@/api/contract'
import { useDispatch, useSelector } from 'react-redux'

/**
 * TradingView 组件
 * @param {string} symbol - 交易品种符号 (必需)
 * @param {string} theme - 主题 ('light' | 'dark')
 * @param {Object} wsData - 实时数据
 */
const TradingView = React.memo(({ symbol, theme = 'light', wsData }) => {
    const dispatch = useDispatch()
    const resolution = useSelector((state) => state.contract.resolution || '15m')

    const [symbolDetail, setSymbolDetail] = useState({})
    const [loading, setLoading] = useState(false)
    const prevSymbolRef = useRef(null)

    // 处理时间间隔变化
    const onChangeInterval = useCallback(
        (newInterval) => {
            dispatch(setResolution(newInterval))
        },
        [dispatch],
    )

    // 获取品种详情
    useEffect(() => {
        if (!symbol || symbol === prevSymbolRef.current) return

        setLoading(true)
        prevSymbolRef.current = symbol

        getStockContractDetailBySymbol(symbol)
            .then((result) => {
                if (result?.data) {
                    setSymbolDetail(result.data)
                }
            })
            .catch((err) => {
                console.log('getStockContractDetailBySymbol error:', err)
                setSymbolDetail({})
            })
            .finally(() => {
                setLoading(false)
            })
    }, [symbol])

    //  TradingView
    const tradingViewComponent = useMemo(() => {
        // 数据未准备好时显示加载
        if (loading || !Object.keys(symbolDetail).length) {
            return (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <ActivityIndicator size="large" />
                </View>
            )
        }

        return (
            <TradingViewWebView
                theme={theme}
                detail={symbolDetail}
                wsData={wsData}
                interval={resolution}
                onChangeInterval={onChangeInterval}
            />
        )
    }, [theme, symbolDetail, wsData, resolution, onChangeInterval, loading])

    return <View style={{ flex: 1 }}>{tradingViewComponent}</View>
})

TradingView.displayName = 'TradingView'

export default TradingView
