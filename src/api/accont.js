import service from '@/api/request.js'
export const assetSnapshot = (days = 7) => {
    return service({
        url: `/api/v1/stock_wallet/total_asset?days=${days}`,
        method: 'get',
    })
}

/**
 * 资金账户资产列表（`/api/v1/stock/myFundAcctList`）
 * @param {{ symbol?: string }} [params] - `symbol` 非必填；不传或 `''` 返回全部；`USDT` 时后端按 USD 查并以 USDT 展示
 */
export const myFundAcctList = (params = {}) => {
    return service({
        url: `/api/v1/stock/myFundAcctList`,
        method: 'post',
        data: {
            symbol: '',
            ...params,
        },
    })
}

export const getLastInAcctType = () => {
    return service({
        url: `/api/v1/user_wallet/lastInAcctType`,
        method: 'post',
    })
}

export const updateLastAcctType = (data) => {
    return service({
        url: `/api/v1/user_wallet/updateLastAcctType`,
        method: 'post',
        data,
    })
}
// 充值状态
export const getRechargeStatus = (params) => {
    return service({
        url: `/api/v1/stock_wallet/history/recharge_notice`,
        method: 'get',
        params,
    })
}
