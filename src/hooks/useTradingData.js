import { useState, useEffect, useCallback, useRef } from 'react'
import tradingSocketService from '@/views/contract/utils/socketservice'
import { useIsFocused,useRoute } from '@react-navigation/native'

const isunSunbWhitelist = ['ContractDetails']
export const useTradingData = (symbol, sType, resolution, marklist) => {
  const [data, setData] = useState(null)
  const [isConnected, setIsConnected] = useState(false)
  const [error, setError] = useState(null)
  const isFocused = useIsFocused()
  const route = useRoute()

   const shouldSubscribe = !isunSunbWhitelist.includes(route.name) && symbol && sType && resolution && isFocused
  // 使用最新的引用
  const marklistRef = useRef(marklist)
  marklistRef.current = marklist
  
  // 数据回调函数
  const handleData = useCallback((newData) => {
    
    setData(newData) 
    setError(null)
  }, [])

  // const unsubscribe = ()=>{
  //   tradingSocketService.unsubscribe()
  // }

  useEffect(() => {
    if (!symbol || !sType || !resolution || !isFocused) return
    
  
    // 订阅数据
    const unsubscribe = tradingSocketService.subscribe(
      symbol, 
      sType, 
      resolution, 
      handleData,
      marklistRef.current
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
      
      if(isunSunbWhitelist.includes(route.name)) return      
      unsubscribe()
      clearInterval(statusTimer)
    }
  }, [route.name,symbol, sType, resolution, handleData]) //需要根据页面是否聚焦取消订阅
  
  return { data, isConnected, error }
}
