import { getStockProductOrderBookList } from '@/api/us-trade'
import {
    setSpotOrderBookV2Whitelist,
    setSpotOrderBookV2WhitelistError,
    setSpotOrderBookV2WhitelistLoading,
} from '@/store/slices/spot-orderbook-v2-slice'

/** 白名单缓存 TTL：5 分钟内不重复拉取 */
const WHITELIST_TTL = 5 * 60 * 1000

/** 防并发：同一时刻只发一个请求 */
let inflight = null

/**
 * 拉取并缓存现货订单簿 v2 白名单（默认不传 type）。
 * @param {import('@reduxjs/toolkit').Dispatch} dispatch
 * @param {() => any} getState
 * @param {{ force?: boolean }} [options]
 */
export function fetchSpotOrderBookWhitelist(dispatch, getState, options = {}) {
    const { force = false } = options

    const state = getState?.()?.spotOrderBookV2
    const fetchedAt = state?.fetchedAt

    if (!force && fetchedAt && Date.now() - fetchedAt < WHITELIST_TTL) {
        return Promise.resolve()
    }

    if (inflight) return inflight

    dispatch(setSpotOrderBookV2WhitelistLoading())

    inflight = getStockProductOrderBookList({})
        .then((res) => {
            const list = Array.isArray(res?.data) ? res.data : []
            dispatch(setSpotOrderBookV2Whitelist(list))
        })
        .catch((error) => {
            console.warn('[spotOrderBookWhitelist] fetch failed:', error)
            dispatch(setSpotOrderBookV2WhitelistError())
        })
        .finally(() => {
            inflight = null
        })

    return inflight
}
