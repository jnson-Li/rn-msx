import BigNumber from 'bignumber.js'

function bn(value) {
    return new BigNumber(typeof value === 'number' ? value : String(value ?? 0))
}

function sumAmounts(levels) {
    if (!Array.isArray(levels)) return new BigNumber(0)
    return levels.reduce((acc, item) => {
        const raw = Array.isArray(item) ? item?.[1] : item?.amount
        const val = bn(raw)
        return val.isFinite() && val.gt(0) ? acc.plus(val) : acc
    }, new BigNumber(0))
}

/**
 * 当前展示档买卖数量占比。
 * 应对「步距聚合 + 排序 + 档位截取」后的 asks/bids 求和，不要用原始全量或 cumulative。
 */
export function computeOrderBookSidePercents(asks, bids) {
    try {
        const bidsTotal = sumAmounts(bids)
        const asksTotal = sumAmounts(asks)
        const combined = bidsTotal.plus(asksTotal)

        if (!combined.gt(0)) {
            return { askPercent: '0', bidPercent: '0', askRatio: 0, bidRatio: 0 }
        }

        const bidPerc = bidsTotal.div(combined).times(100)
        const askPerc = new BigNumber(100).minus(bidPerc)
        if (!bidPerc.isFinite() || !askPerc.isFinite()) {
            return { askPercent: '0', bidPercent: '0', askRatio: 0, bidRatio: 0 }
        }

        const bidRounded = bidPerc.decimalPlaces(0, BigNumber.ROUND_HALF_UP)
        const askRounded = new BigNumber(100).minus(bidRounded)

        return {
            askPercent: askRounded.toFixed(0),
            bidPercent: bidRounded.toFixed(0),
            askRatio: askPerc.toNumber(),
            bidRatio: bidPerc.toNumber(),
        }
    } catch {
        return { askPercent: '0', bidPercent: '0', askRatio: 0, bidRatio: 0 }
    }
}
