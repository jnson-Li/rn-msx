import service from '@/api/request.js'

// 获取账户持仓
export const getTokenBalance = (data) => {
    return service({
        url: `/api/v1/wallet/balance/${data.chain}/${data.wa}`,
        method: 'get',
    })
}

// 交易历史列表
export const queryOverviewTradeHistory = (data) => {
    return service({
        url: `/api/v1/wallet/history/${data.chain}/${data.ca}`,
        method: 'get',
    })
}

// 获取24小时成交信息
export const get24hTradeInfo = (data) => {
    return service({
        url: `/api/v1/user_wallet/tradeinfo`,
        method: 'get',
    })
}

// 获取账户的累计分红和可提取分红
export const getAccountDividendSummary = () => {
    return service({
        url: `/api/v1/account/dividend-summary`,
        method: 'get',
    })
}

// 分红提现
export const withdrawDividend = (data) => {
    return service({
        url: `/api/v1/account/dividend-withdraw`,
        method: 'post',
        data,
    })
}
// 获取美股资产
export const getUsStockAssets = (data) => {
    return service({
        url: `/api/v1/stock/assetChart`,
        method: 'post',
        data,
    })
}
// 股票-用户股票资产统计
export const getUsStockAssetStatistics = (data) => {
    return service({
        url: `/api/v1/stock/assetStat`,
        method: 'post',
        data,
    })
}
