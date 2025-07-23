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
