import { normalizeMiniTickerSymbol } from './resolveWsSymbol'
import {
    isMiniTickerDashPlaceholder,
    isValidMiniTickerClose,
    MINI_TICKER_DASH,
} from './miniTickerUtils'
import {
    OPEN_STATUS_NOT_OPENED,
    OPEN_STATUS_OPENED,
    normalizeOpenStatus,
} from '@/features/opening-countdown/openingFields'

/**
 * 把 WS miniTickerArr 单条数据归一化为内部结构。
 * 有效最新价约定：close/c 非空且 > 0；"--" 为占位，原样透传展示。
 * @param {object} item
 * @returns {import('./miniTickerStore').MiniTickerQuote | null}
 */
export function normalizeMiniTickerItem(item) {
    if (!item || item.s == null) return null

    const symbol = normalizeMiniTickerSymbol(item.s)
    if (!symbol) return null

    const openStatus = normalizeOpenStatus(item.open_status ?? item.openStatus)
    const openTimeRaw = item.open_time ?? item.openTime
    const openTimeNum = Number(openTimeRaw)

    return {
        symbol,
        close: String(item.c ?? ''),
        open: String(item.o ?? ''),
        high: String(item.h ?? ''),
        low: String(item.l ?? ''),
        volume: String(item.v ?? ''),
        pricePct: String(item.P ?? ''),
        time: Number(item.E) || 0,
        openStatus,
        openTime: Number.isFinite(openTimeNum) && openTimeNum > 0 ? openTimeNum : undefined,
    }
}

/** 把 v2 WS 消息体转成归一化数组。 */
export function normalizeV2MiniTickerArr(message) {
    const arr = message?.data
    if (!Array.isArray(arr)) return []

    const result = []
    for (const item of arr) {
        const normalized = normalizeMiniTickerItem(item)
        if (normalized) result.push(normalized)
    }
    return result
}

/** 转成 MarketList / 弹窗行可消费的 quote 结构（含开盘字段，供倒计时门闸 liveSource）。 */
export function miniTickerToMarketQuote(ticker) {
    if (!ticker) return null

    const hasPrice = isValidMiniTickerClose(ticker.close)
    const hasDashPrice = isMiniTickerDashPlaceholder(ticker.close)
    const hasDashPct = isMiniTickerDashPlaceholder(ticker.pricePct)
    const hasOpening =
        ticker.openStatus === OPEN_STATUS_OPENED ||
        ticker.openStatus === OPEN_STATUS_NOT_OPENED ||
        (ticker.openTime != null && ticker.openTime > 0)
    if (!hasPrice && !hasDashPrice && !hasDashPct && !hasOpening) return null

    let price
    let lastPrice
    if (hasDashPrice) {
        price = MINI_TICKER_DASH
        lastPrice = MINI_TICKER_DASH
    } else {
        const parsed = Number(ticker.close)
        price = Number.isFinite(parsed) ? parsed : 0
        lastPrice = price
    }

    let todaysChangePerc
    let changePct
    if (hasDashPct) {
        todaysChangePerc = MINI_TICKER_DASH
        changePct = MINI_TICKER_DASH
    } else {
        const parsed = Number(ticker.pricePct)
        todaysChangePerc = Number.isFinite(parsed) ? parsed : 0
        changePct = todaysChangePerc
    }

    const quote = {
        price,
        lastPrice,
        todaysChangePerc,
        changePct,
    }

    if (
        ticker.openStatus === OPEN_STATUS_OPENED ||
        ticker.openStatus === OPEN_STATUS_NOT_OPENED
    ) {
        quote.openStatus = ticker.openStatus
        quote.open_status = ticker.openStatus
    }
    if (ticker.openTime != null && ticker.openTime > 0) {
        quote.openTime = ticker.openTime
        quote.open_time = ticker.openTime
    }

    return quote
}

export function miniTickerToLiveSource(ticker) {
    if (!ticker) return undefined
    const live = {}
    if (
        ticker.openStatus === OPEN_STATUS_OPENED ||
        ticker.openStatus === OPEN_STATUS_NOT_OPENED
    ) {
        live.openStatus = ticker.openStatus
        live.open_status = ticker.openStatus
    }
    if (ticker.openTime != null && ticker.openTime > 0) {
        live.openTime = ticker.openTime
        live.open_time = ticker.openTime
    }
    if (ticker.close != null && ticker.close !== '') {
        live.c = ticker.close
        live.close = ticker.close
        live.price = ticker.close
        live.lastPrice = ticker.close
    }
    return Object.keys(live).length ? live : undefined
}

export { isValidMiniTickerClose } from './miniTickerUtils'
