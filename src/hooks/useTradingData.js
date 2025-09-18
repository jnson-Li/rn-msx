import { useState, useEffect, useMemo, useRef } from 'react'
import { useSelector } from 'react-redux'
import tradingSocketService from '@/views/contract/utils/socketservice'
import { useIsFocused } from '@react-navigation/native'

function isArrayEqual(arr1, arr2) {
    if (arr1 === arr2) return true
    if (!arr1 || !arr2) return false
    if (arr1.length !== arr2.length) return false
    for (let i = 0; i < arr1.length; i++) {
        if (arr1[i] !== arr2[i]) return false
    }
    return true
}

export const useTradingData = () => {
    const [data, setData] = useState(null)
    const [isConnected, setIsConnected] = useState(false)
    const [error, setError] = useState(null)
    const isFocused = useIsFocused()

    const currentContract = useSelector((state) => state.contract.currentContract)
    const resolution = useSelector((state) => state.contract.resolution || '15m')
    const contractPublicInfo = useSelector((state) => state.contract.contractPublicInfo)

    const symbol = currentContract?.symbol
    const sType = currentContract?.type

    const stableMarklistRef = useRef([])

    // 获取当前 marklist
    const currentMarklist = useMemo(() => {
        return contractPublicInfo?.myPositions?.map((item) => item.symbol) || []
    }, [contractPublicInfo?.myPositions])

    // **重要：对比前后 marklist，只有真正变化时才更新**
    if (!isArrayEqual(stableMarklistRef.current, currentMarklist)) {
        stableMarklistRef.current = currentMarklist
    }

    const stableMarklist = stableMarklistRef.current

    useEffect(() => {
        if (!symbol || !sType || !resolution || !isFocused) {
            return
        }

        const handleData = (newData) => {
            setData(newData)
            setError(null)
        }

        const handleError = (errorData) => {
            setError(errorData)
        }

        // 订阅数据
        const unsubscribe = tradingSocketService.subscribe(
            symbol,
            sType,
            resolution,
            handleData,
            stableMarklist,
            handleError,
        )

        const checkConnectionStatus = () => {
            setIsConnected(tradingSocketService.getConnectionStatus())
        }

        checkConnectionStatus()

        const statusTimer = setInterval(checkConnectionStatus, 5000)

        return () => {
            if (unsubscribe) {
                unsubscribe()
            }
            clearInterval(statusTimer)
        }
    }, [symbol, sType, resolution, isFocused, stableMarklist])

    // 切换 symbol 时 重置数据
    useEffect(() => {
        if (symbol) {
            setData(null)
            setError(null)
        }
    }, [symbol])

    return {
        data,
        isConnected,
        error,
        symbol,
        sType,
        resolution,
        marklist: stableMarklist,
    }
}
