import { useCallback } from 'react'
import { useFocusEffect } from '@react-navigation/native'

import { useSetTradeRealtimeTarget } from '@/features/trade/shared/context/TradeRealtimeScope'

/**
 * 页面获得焦点时同步行情订阅目标；失焦时不 reset，由下一个焦点页面覆盖。
 */
export function useSyncTradeRealtimeTarget({ mode, symbol, marklist }) {
    const setTarget = useSetTradeRealtimeTarget()

    useFocusEffect(
        useCallback(() => {
            setTarget({ mode, symbol, marklist })
        }, [mode, symbol, marklist, setTarget]),
    )
}
