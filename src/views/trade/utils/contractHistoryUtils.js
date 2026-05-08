import { formatTimestamp } from '@/utils/utils'

export const formatContractAction = (item, t) => {
    const isOpen = Number(item?.openFlag) === 1
    const isLong = Number(item?.longFlag) === 1

    return `${isOpen ? t('stonks_open') : t('stonks_close')}${
        isLong ? t('stonks_open_long') : t('stonks_open_short')
    }`
}

export const getContractActionColor = (item) => {
    const isOpen = Number(item?.openFlag) === 1
    const isLong = Number(item?.longFlag) === 1

    if (isOpen) {
        return isLong ? '--color-text-up' : '--color-text-down'
    }

    return isLong ? '--color-text-down' : '--color-text-up'
}

export const formatContractSymbol = (item) => {
    if (!item?.symbol) return '--'
    return Number(item?.coType) === 1 ? `${item.symbol}USDT` : item.symbol
}

export const formatContractQtyUnit = (item) => {
    if (!item?.symbol) return '--'
    if (Number(item?.coType) === 1) return `${item.symbol}.M`
    if (Number(item?.coType) === 2) return item.symbol
    return String(item.symbol).replace('USDT', '')
}

export const formatContractTime = (value) => {
    if (!value) return '--'
    return formatTimestamp(value, 'YYYY-MM-DD HH:mm:ss')
}
