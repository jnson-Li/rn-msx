import { useEffect, useRef } from 'react'
import { AppState } from 'react-native'
import { useDispatch, useSelector, useStore } from 'react-redux'

import { fetchSpotOrderBookWhitelist } from '@/features/trade/shared/services/spotOrderBookWhitelistService'

/**
 * 应用启动 / 回前台时预拉取现货订单簿 v2 白名单，写入 Redux。
 * 时机与 ContractWsV2Bootstrap 一致：启动、登录补拉、回前台按 TTL 刷新。
 */
export default function SpotOrderBookWhitelistBootstrap() {
    const dispatch = useDispatch()
    const store = useStore()
    const isLoggedIn = useSelector((state) => state.user.isLoggedIn)
    const appStateRef = useRef(AppState.currentState)
    const prevIsLoggedInRef = useRef(isLoggedIn)

    useEffect(() => {
        fetchSpotOrderBookWhitelist(dispatch, store.getState)
    }, [dispatch, store])

    useEffect(() => {
        const wasLoggedIn = prevIsLoggedInRef.current
        prevIsLoggedInRef.current = isLoggedIn

        if (!isLoggedIn || wasLoggedIn) return

        const status = store.getState()?.spotOrderBookV2?.status
        const force = status === 'idle' || status === 'error'
        fetchSpotOrderBookWhitelist(dispatch, store.getState, { force })
    }, [dispatch, isLoggedIn, store])

    useEffect(() => {
        const sub = AppState.addEventListener('change', (nextState) => {
            const prevState = appStateRef.current

            if (
                (prevState === 'background' || prevState === 'inactive') &&
                nextState === 'active'
            ) {
                fetchSpotOrderBookWhitelist(dispatch, store.getState)
            }

            appStateRef.current = nextState
        })

        return () => sub.remove()
    }, [dispatch, store])

    return null
}
