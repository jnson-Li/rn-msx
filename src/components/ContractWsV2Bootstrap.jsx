import { useEffect, useRef } from 'react'
import { AppState } from 'react-native'
import { useDispatch, useStore } from 'react-redux'

import { fetchContractV2Whitelist } from '@/features/trade/shared/services/contractV2WhitelistService'

/**
 * 应用启动 / 回前台时预拉取合约 WS v2 白名单（coType=0 全部），写入 Redux 常驻。
 * 白名单用于判断哪些 symbol 走 v2 WS，以及是否启用 App 级 miniTicker 列表行情。
 *
 * 该接口无需 token，登录与否均可请求：
 * - App 启动时拉取（含未登录游客）；
 * - 登录 / 登出不清空白名单，避免游客态与登录态来回切换时重复断连 miniTicker；
 * - 回到前台时按 TTL 刷新一次（见 contractV2WhitelistService）。
 *
 * 下游消费：
 * - useContractWsVersion(symbol)：单品种 v1 / v2 通道判断
 * - useMarketWsQuoteEnabled：列表是否走 miniTicker（见 marketQuoteConfig.MARKET_LIST_QUOTE_SOURCE）
 */
export default function ContractWsV2Bootstrap() {
    const dispatch = useDispatch()
    const store = useStore()
    const appStateRef = useRef(AppState.currentState)

    // 挂载时拉取白名单（未登录也可请求）
    useEffect(() => {
        fetchContractV2Whitelist(dispatch, store.getState)
    }, [dispatch, store])

    // 从后台回到前台：命中 TTL 则跳过，否则刷新白名单
    useEffect(() => {
        const sub = AppState.addEventListener('change', (nextState) => {
            const prevState = appStateRef.current

            if (
                (prevState === 'background' || prevState === 'inactive') &&
                nextState === 'active'
            ) {
                fetchContractV2Whitelist(dispatch, store.getState)
            }

            appStateRef.current = nextState
        })

        return () => sub.remove()
    }, [dispatch, store])

    return null
}
