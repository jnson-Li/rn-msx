import { useEffect, useRef } from 'react'
import { AppState } from 'react-native'
import { useDispatch, useSelector, useStore } from 'react-redux'

import { fetchContractV2Whitelist } from '@/features/trade/shared/services/contractV2WhitelistService'

/**
 * 应用启动 / 回前台时预拉取合约 WS v2 白名单（coType=0 全部），写入 Redux 常驻。
 * 白名单用于判断哪些 symbol 走 v2 WS，以及是否启用 App 级 miniTicker 列表行情。
 *
 * 该接口无需 token，登录与否均可请求：
 * - App 启动时拉取（含未登录游客）；
 * - 登录 / 登出不清空白名单（resetAppSession 会保留 contractWsV2），避免切号后空窗误走 v1；
 * - 登录成功时补拉一次（TTL 内复用缓存）；若白名单仍 idle/error 则强制刷新；
 * - 回到前台时按 TTL 刷新一次（见 contractV2WhitelistService）。
 *
 * 下游消费：
 * - useContractWsVersion(symbol)：单品种 v1 / v2 通道判断
 * - useMarketWsQuoteEnabled：列表是否走 miniTicker（见 marketQuoteConfig.MARKET_LIST_QUOTE_SOURCE）
 */
export default function ContractWsV2Bootstrap() {
    const dispatch = useDispatch()
    const store = useStore()
    const isLoggedIn = useSelector((state) => state.user.isLoggedIn)
    const appStateRef = useRef(AppState.currentState)
    const prevIsLoggedInRef = useRef(isLoggedIn)

    // 挂载时拉取白名单（未登录也可请求）
    useEffect(() => {
        fetchContractV2Whitelist(dispatch, store.getState)
    }, [dispatch, store])

    // 切号/重新登录：补拉白名单。若当前为空窗（idle/error）则强制刷新，避免 v2 误走 v1。
    useEffect(() => {
        const wasLoggedIn = prevIsLoggedInRef.current
        prevIsLoggedInRef.current = isLoggedIn

        if (!isLoggedIn || wasLoggedIn) return

        const status = store.getState()?.contractWsV2?.status
        const force = status === 'idle' || status === 'error'
        fetchContractV2Whitelist(dispatch, store.getState, { force })
    }, [dispatch, isLoggedIn, store])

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
