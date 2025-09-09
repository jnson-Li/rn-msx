import { useState, useEffect, useCallback } from 'react'
import tradingSocketService from '@/views/contract/utils/socketservice'

export const useTradingData = (symbol, sType, resolution, marklist) => {
  const [data, setData] = useState(null)
  const [isConnected, setIsConnected] = useState(false)
  const [error, setError] = useState(null)

  // 数据回调函数
  const handleData = useCallback((newData) => {
    setData(newData)
    setError(null)
  }, [])

  useEffect(() => {
    if (!symbol || !sType || !resolution) return
  
    // 订阅数据
    const unsubscribe = tradingSocketService.subscribe(
      symbol, 
      sType, 
      resolution, 
      handleData,
      marklist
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
  }, [symbol, sType, resolution, handleData])

  return { data, isConnected, error }
}