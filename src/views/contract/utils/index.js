export const calculateActualMargin = (adjustedBalance, leverage) => {
    if (typeof adjustedBalance !== 'number' || adjustedBalance < 0) {
        throw new Error('调整后余额必须是非负数')
    }

    if (typeof leverage !== 'number' || leverage < 1) {
        throw new Error('杠杆倍数必须≥1')
    }

    // 计算原始钱包余额 (反向计算)
    const walletBalance = adjustedBalance / leverage

    // 实际保证金 (等于原始钱包余额)
    const margin = walletBalance

    const formatNumber = (num) => {
        return Number.isInteger(num) ? num.toString() : num.toFixed(2)
    }

    return {
        originalBalance: formatNumber(walletBalance), // 原始钱包余额
        actualMargin: formatNumber(margin), // 实际使用的保证金
        adjustedBalance: formatNumber(adjustedBalance), // 杠杆调整后的余额
        leverage, // 使用的杠杆倍数
    }
}

export const isEmpty = (value, treatZeroStringAsEmpty = false) => {
    // null 或 undefined
    if (value === null || value === undefined) return true

    if (typeof value === 'string') {
        const trimmed = value.trim()
        if (trimmed === '') return true
        if (treatZeroStringAsEmpty && trimmed === '0') return true
        return false
    }

    if (Array.isArray(value)) return value.length === 0

    if (typeof value === 'object') return Object.keys(value).length === 0

    if (typeof value === 'number') return value === 0

    return false
}

export const calculatePositionPnL = (position, markPrices)=>{
    // 如果没有对应的标记价格，直接返回原数据
    if (!markPrices || !markPrices[position.symbol]) {
        return position;
    }

    const newMarkPrice = parseFloat(markPrices[position.symbol]);
    const avgPrice = parseFloat(position.avgPrice);
    const quantity = parseFloat(position.nowVolTotal);
    const posMargin = parseFloat(position.posMargin);
    const isLong = position.longFlag === 1;

    // 计算价格差
    const priceDiff = isLong ? 
        (newMarkPrice - avgPrice) : 
        (avgPrice - newMarkPrice);

    // 计算未实现盈亏
    const unrealizedPnL = priceDiff * quantity;

    // 回报率 = 未实现盈亏 / 仓位保证金（与持仓卡片展示的 posMargin 一致）
    const returnRate = posMargin > 0 ? 
        (unrealizedPnL / posMargin) * 100 : 0;

    return {
        ...position,
        markPrice: newMarkPrice.toString(),
        pnl: unrealizedPnL.toFixed(2),
        rateReturn: returnRate.toFixed(2)
    };
}