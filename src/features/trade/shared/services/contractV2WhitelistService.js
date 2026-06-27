import { getFuturesStockOrderBookList } from '@/api/contract'
import {
    setContractV2Whitelist,
    setContractV2WhitelistError,
    setContractV2WhitelistLoading,
} from '@/store/slices/contract-ws-v2-slice'

/** 白名单缓存 TTL：5 分钟内不重复拉取 */
const WHITELIST_TTL = 5 * 60 * 1000

/** 防并发：同一时刻只发一个请求 */
let inflight = null

/**
 * 拉取并缓存合约 WS v2 白名单（coType=0 全部：美股/港股/数字货币共用一份）。
 * @param {import('@reduxjs/toolkit').Dispatch} dispatch
 * @param {() => any} getState
 * @param {{ force?: boolean }} [options]
 */
export function fetchContractV2Whitelist(dispatch, getState, options = {}) {
    const { force = false } = options

    const state = getState?.()?.contractWsV2
    const fetchedAt = state?.fetchedAt

    // 命中 TTL 缓存则直接复用
    if (!force && fetchedAt && Date.now() - fetchedAt < WHITELIST_TTL) {
        return Promise.resolve()
    }

    if (inflight) return inflight

    dispatch(setContractV2WhitelistLoading())

    inflight = getFuturesStockOrderBookList({ coType: 0 })
        .then((res) => {
            const list = Array.isArray(res?.data) ? res.data : []
            dispatch(setContractV2Whitelist(list))
        })
        .catch((error) => {
            console.warn('[contractV2Whitelist] fetch failed:', error)
            dispatch(setContractV2WhitelistError())
        })
        .finally(() => {
            inflight = null
        })

    return inflight
}
