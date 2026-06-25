import { useEffect, useRef } from 'react'
import { AppState } from 'react-native'
import { useDispatch, useSelector, useStore } from 'react-redux'

import { fetchContractV2Whitelist } from '@/features/trade/shared/services/contractV2WhitelistService'
import { resetContractV2Whitelist } from '@/store/slices/contract-ws-v2-slice'

/**
 * 应用启动 / 登录后预拉取合约 WS v2 白名单（coType=0 全部），写入 Redux 常驻。
 * 该接口请求头需要 token，未登录时不会成功，因此仅在已登录时拉取：
 * - 已登录用户启动（isLoggedIn 从 persist 恢复为 true）时拉取；
 * - 未登录用户登录成功（isLoggedIn 变为 true）后自动补拉；
 * - 登出后清空白名单，等下次登录再拉。
 * 回到前台时按 TTL 刷新一次。
 */
export default function ContractWsV2Bootstrap() {
    const dispatch = useDispatch()
    const store = useStore()
    const isLoggedIn = useSelector((state) => state.user.isLoggedIn)
    const appStateRef = useRef(AppState.currentState)

    useEffect(() => {
        if (isLoggedIn) {
            fetchContractV2Whitelist(dispatch, store.getState)
        } else {
            dispatch(resetContractV2Whitelist())
        }
    }, [dispatch, store, isLoggedIn])

    useEffect(() => {
        const sub = AppState.addEventListener('change', (nextState) => {
            const prevState = appStateRef.current

            if (
                isLoggedIn &&
                (prevState === 'background' || prevState === 'inactive') &&
                nextState === 'active'
            ) {
                fetchContractV2Whitelist(dispatch, store.getState)
            }

            appStateRef.current = nextState
        })

        return () => sub.remove()
    }, [dispatch, store, isLoggedIn])

    return null
}
