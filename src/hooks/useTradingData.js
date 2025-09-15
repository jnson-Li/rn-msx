import { useState, useEffect, useCallback, useRef } from 'react'
import tradingSocketService from '@/views/contract/utils/socketservice'
import { useIsFocused, useRoute } from '@react-navigation/native'

const isunSunbWhitelist = ['ContractDetails']
export const useTradingData = (symbol, sType, resolution, marklist) => {
    const [data, setData] = useState(null)
    const [isConnected, setIsConnected] = useState(false)
    const [error, setError] = useState(null)
    const isFocused = useIsFocused()

    // 使用最新的引
    const marklistRef = useRef(marklist)
    marklistRef.current = marklist

    // const unsubscribe = ()=>{
    //   tradingSocketService.unsubscribe()
    // }

    useEffect(() => {
        if (!symbol || !sType || !resolution || !isFocused) return

        // 数据回调函数
        const handleData = (newData) => {
            setData(newData)
            setError(null)
        }

        // 订阅数据
        const unsubscribe = tradingSocketService.subscribe(
            symbol,
            sType,
            resolution,
            handleData,
            marklistRef.current,
        )

        // 监听连接状态
        const checkConnectionStatus = () => {
            setIsConnected(tradingSocketService.getConnectionStatus())
        }

        // 初始检查
        checkConnectionStatus()

        // 定期检查连接状态
        const statusTimer = setInterval(checkConnectionStatus, 5000)

        // 清理函数
        return () => {
            unsubscribe()
            clearInterval(statusTimer)
        }
    }, [symbol, sType, resolution, isFocused]) //需要根据页面是否聚焦取消订阅

    return { data, isConnected, error }
}
