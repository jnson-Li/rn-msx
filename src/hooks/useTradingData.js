import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import tradingSocketService from '@/views/contract/utils/socketservice'
import { useIsFocused } from '@react-navigation/native'
import { pubSub } from '@/views/contract/utils/pubsub'

function isArrayEqual(arr1, arr2) {
    if (arr1 === arr2) return true
    if (!arr1 || !arr2) return false
    if (arr1.length !== arr2.length) return false
    for (let i = 0; i < arr1.length; i++) {
        if (arr1[i] !== arr2[i]) return false
    }
    return true
}

export const useTradingData = (posList) => {
    const dispatch = useDispatch()

    const dataRef = useRef(null)
    const errorRef = useRef(null)
    const isConnecting = useRef(false)
    const isFocused = useIsFocused()

    const currentContract = useSelector((state) => state.contract.currentContract)
    const resolution = useSelector((state) => state.contract.resolution) || '15m'
    // const contractPublicInfo = useSelector((state) => state.contract.contractPublicInfo)

    const symbol = currentContract?.symbol
    const sType = currentContract?.type

    const currentPositionsRef = useRef(posList)
    const stableMarklistRef = useRef([])

    useEffect(() => {
        currentPositionsRef.current = posList
    }, [posList])

    const currentMarklist = useMemo(() => {
        return posList?.map((item) => item.symbol) || []
    }, [posList])

    if (!isArrayEqual(stableMarklistRef.current, currentMarklist)) {
        stableMarklistRef.current = currentMarklist
    }

    const stableMarklist = stableMarklistRef.current

    const handleData = useCallback(
        (newData) => {
            dataRef.current = newData
            errorRef.current = null

            // 这里确保只处理“当前选中的合约”
            if (
                newData?.close &&
                newData?.symbol &&
                newData.symbol === `kline_his_sp:${symbol}:${resolution}`
            ) {
                pubSub.publish('RealTimeData', newData)
            }
        },
        [dispatch, symbol, resolution],
    )

    useEffect(() => {
        if (!symbol || !sType || !resolution || !isFocused) {
            return
        }

        const handleError = (errorData) => {
            errorRef.current = errorData
        }

        const unsubscribe = tradingSocketService.subscribe(
            symbol,
            sType,
            resolution,
            handleData,
            stableMarklist,
            handleError,
        )

        const checkConnectionStatus = () => {
            // setIsConnected(tradingSocketService.getConnectionStatus())
            isConnecting.current = tradingSocketService.getConnectionStatus()
        }

        checkConnectionStatus()
        const statusTimer = setInterval(checkConnectionStatus, 5000)

        return () => {
            // pubSub.clear()
            if (unsubscribe) {
                unsubscribe()
            }
            clearInterval(statusTimer)
        }
    }, [symbol, sType, resolution, isFocused, stableMarklist, handleData])

    useEffect(() => {
        if (symbol) {
            dataRef.current = null
            errorRef.current = null
        }
    }, [symbol])

    return {
        data: dataRef.current,
        isConnected: isConnecting.current,
        error: errorRef.current,
        symbol,
        sType,
        resolution,
        marklist: stableMarklist,
    }
}
