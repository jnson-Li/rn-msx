import { truncateDecimalTrimZero } from '@/utils/utils'
import { jsTheme } from '@/theme/jstheme'

export const AFFIRM_CONFIRMED = 1
export const AFFIRM_PENDING = 2
export const SUBSCRIBE_SUCCESS_STATUS = 1
export const SUBSCRIBE_NOT_ALLOTTED_STATUS = 2

function formatAmountNumber(value, precision = 2) {
    const num = Number(value)
    if (Number.isNaN(num)) return null
    return truncateDecimalTrimZero(Math.abs(num), precision, true)
}

export function formatSignedAmount(value, sign = '-', precision = 2) {
    const formatted = formatAmountNumber(value, precision)
    if (formatted == null) return '--'
    if (sign === '+') return `+${formatted}`
    if (sign === '-') return `-${formatted}`
    const num = Number(value)
    if (num > 0) return `-${formatted}`
    if (num < 0) return `+${formatted}`
    return formatted
}

export function formatSubscribeRecordAmount(item) {
    const affirm = Number(item?.affirm)
    if (affirm === AFFIRM_PENDING) return '--'
    if (affirm !== AFFIRM_CONFIRMED) {
        const fallbackAmount = Number(item?.amount ?? item?.buyVolTotal ?? 0)
        if (Number.isNaN(fallbackAmount)) return '--'
        return formatSignedAmount(fallbackAmount, '-')
    }

    const status = Number(item?.currentStatus ?? item?.status)
    if (status === SUBSCRIBE_SUCCESS_STATUS) {
        return formatSignedAmount(item?.ballot_amt, '-')
    }
    if (status === SUBSCRIBE_NOT_ALLOTTED_STATUS) {
        const amount = Number(item?.amount)
        const ballotAmt = Number(item?.ballot_amt)
        if (Number.isNaN(amount) || Number.isNaN(ballotAmt)) return '--'
        return formatSignedAmount(amount - ballotAmt, '-')
    }

    return formatSignedAmount(item?.amount, '-')
}

export function formatRedeemRecordAmount(item) {
    return formatSignedAmount(item?.amount, '+')
}

export function formatSubscribeDetailAmount(item) {
    const amount = formatSubscribeRecordAmount(item)
    if (amount === '--') return '--'
    return `${amount} USDT`
}

export function formatRedeemDetailAmount(item) {
    const amount = formatRedeemRecordAmount(item)
    if (amount === '--') return '--'
    return `${amount} USDT`
}

export function formatUsdtPrice(value) {
    if (value == null || value === '') return '--'
    return `${truncateDecimalTrimZero(value, 6, true)} USDT`
}

export function formatSubscribeConfirmedShares(record) {
    if (Number(record?.affirm) === AFFIRM_PENDING) return '--'
    if (Number(record?.affirm) !== AFFIRM_CONFIRMED) return '--'
    if (record?.ballot_vol == null) return '--'
    return `${truncateDecimalTrimZero(record.ballot_vol, 8, true)} MU`
}

export function formatSubscribeUnallocatedShares(record) {
    if (Number(record?.affirm) === AFFIRM_PENDING) return '--'
    if (Number(record?.affirm) !== AFFIRM_CONFIRMED) return '--'
    const vol = Number(record?.vol)
    const ballotVol = Number(record?.ballot_vol)
    if (Number.isNaN(vol) || Number.isNaN(ballotVol)) return '--'
    return `${truncateDecimalTrimZero(Math.max(vol - ballotVol, 0), 8, true)} MU`
}

export function getSubscribeAmountColorStyle(record, styles, amount) {
    const displayAmount = amount ?? formatSubscribeRecordAmount(record)
    if (displayAmount === '--') {
        return { className: 'text-[--color-text]', style: null }
    }
    const status = Number(record?.currentStatus ?? record?.status)
    const isNotAllotted =
        status === SUBSCRIBE_NOT_ALLOTTED_STATUS && Number(record?.affirm) === AFFIRM_CONFIRMED
    if (isNotAllotted) {
        return { className: 'text-[--color-text]', style: null }
    }
    return { className: undefined, style: styles.recordAmount }
}

export function getRedeemAmountColorStyle(theme) {
    return { color: jsTheme[theme].colorTextSuccess }
}
