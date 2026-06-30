import { useEffect } from 'react'
import { AppState } from 'react-native'
import { useSelector } from 'react-redux'

import contractV2SocketGateway from '@/features/trade/shared/services/contractV2SocketGateway'
import { miniTickerStore } from './miniTickerStore'
import { selectMarketWsQuoteEnabled } from './useMarketWsQuoteEnabled'

/**
 * App 级 miniTicker 订阅：列表固定 miniTicker 模式时始终连接；否则见 useMarketWsQuoteEnabled。
 */
export default function MiniTickerBootstrap() {
    const isWsQuoteEnabled = useSelector(selectMarketWsQuoteEnabled)

    useEffect(() => {
        if (!isWsQuoteEnabled) {
            miniTickerStore.reset()
            return undefined
        }

        const unsubscribe = contractV2SocketGateway.subscribeMiniTickerArr((items) => {
            miniTickerStore.upsertBatch(items)
        })

        return () => {
            unsubscribe()
            miniTickerStore.reset()
        }
    }, [isWsQuoteEnabled])

    useEffect(() => {
        if (!isWsQuoteEnabled) return undefined

        const subscription = AppState.addEventListener('change', (nextState) => {
            if (nextState === 'background') {
                miniTickerStore.reset()
            }
        })

        return () => subscription.remove()
    }, [isWsQuoteEnabled])

    return null
}
