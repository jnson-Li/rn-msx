import service from '@/api/request.js'
import { notifyFavoriteAdded, notifyFavoriteRemoved } from '@/utils/notifyFavoriteChanged'

// 合约-股票-获取合约产品列表信息(分页)
export const getStockContractProducts = (data) => {
    return service({
        url: '/api/v1/co/stock/product/page',
        method: 'post',
        data,
    })
}

// 合约-股票-创建订单
// 命中合约 WS v2 白名单时走 futures 下单接口，参数体一致；其余沿用老接口
export const createStockContractOrder = (data, { isV2 = false } = {}) => {
    return service({
        url: isV2 ? '/api/v1/futures/stock/order/trade' : '/api/v1/co/stock/order/trade',
        method: 'post',
        data,
    })
}

// 合约-股票-取消订单
// 命中合约 WS v2 白名单时走 futures 撤单接口，参数体一致；其余沿用老接口
export const cancelStockContractOrder = (data, { isV2 = false } = {}) => {
    return service({
        url: isV2 ? '/api/v1/futures/stock/order/cancel' : '/api/v1/co/stock/order/cancel',
        method: 'post',
        data,
    })
}

// 合约-股票-历史订单
export const getStockContractHistoryOrders = (data) => {
    return service({
        url: '/api/v1/co/stock/order/hisPage',
        method: 'post',
        data,
    })
}
// 合约-股票-历史委托
export const getStockContractHistoryEntrust = (data) => {
    return service({
        url: '/api/v1/co/stock/order/entrustHis',
        method: 'post',
        data,
    })
}

// 合约-股票-限价订单列表
export const getStockContractLimitOrders = (data) => {
    return service({
        url: '/api/v1/co/stock/order/limit',
        method: 'post',
        data,
    })
}

// 合约-股票-股票合约持仓列表
export const getStockContractPositions = (data) => {
    return service({
        url: '/api/v1/co/pos/list',
        method: 'post',
        data,
    })
}

// 合约-股票-持仓设置止盈止损订单
export const stockContractPositionProfitLoss = (data) => {
    return service({
        url: '/api/v1/co/pos/setProfitLoss',
        method: 'post',
        data,
    })
}

// 合约-股票-用户获取币种配置
export const getStockContractUserConfig = (data) => {
    return service({
        url: '/api/v1/co/stock/user/config',
        method: 'post',
        data,
    })
}

// 合约-股票-用户更新杠杆
export const updateStockContractUserLeverage = (data) => {
    return service({
        url: '/api/v1/co/stock/user/updateLeverage',
        method: 'post',
        data,
    })
}

// 合约-股票-用户切换保证金
export const updateStockContractUserMargin = (data) => {
    return service({
        url: '/api/v1/co/stock/user/cutMarginMode',
        method: 'post',
        data,
    })
}

// 合约-用户资金费率记录(分页)
export const getUserFundingRateRecords = (data) => {
    return service({
        url: '/api/v1/co/fund/page',
        method: 'post',
        data,
    })
}

// 合约-获取资金费率
export const getContractFundingRate = (params) => {
    return service({
        url: '/api/v1/co/fund/get',
        method: 'get',
        params,
    })
}

// 合约-股票-历史仓位列表
export const getStockContractHistoryPositions = (data) => {
    return service({
        url: '/api/v1/co/pos/his',
        method: 'post',
        data,
    })
}

// 添加收藏
export const favoriteAdd = (params) => {
    return service({
        url: `/api/v1/favorite/${params.symbol}/${params.type}`,
        method: 'post',
    }).then((res) => {
        if (res?.extra?.code !== 0) {
            const error = new Error(res?.extra?.msg || 'Favorite add failed')
            error.response = res
            throw error
        }
        if (res?.extra?.code === 0) {
            notifyFavoriteAdded(params?.symbol)
        }

        return res
    })
}
// 删除收藏
export const favoriteDelete = (params) => {
    return service({
        url: `/api/v1/favorite/del/${params.symbol}/${params.type}`,
        method: 'post',
    }).then((res) => {
        if (res?.extra?.code !== 0) {
            const error = new Error(res?.extra?.msg || 'Favorite delete failed')
            error.response = res
            throw error
        }
        if (res?.extra?.code === 0) {
            notifyFavoriteRemoved(params?.symbol)
        }

        return res
    })
}
// 获取合约详情
export const queryContractDetail = (data, params) => {
    return service({
        // url: `/api/v1/stockhome/detail/${data}`,
        url: `/api/v1/co/spot/product/detail/${data}`,
        method: 'get',
        params: params,
    })
}

// 合约-逐仓追加保证金
export const addMarginToIsolatedPosition = (data) => {
    return service({
        url: '/api/v1/co/pos/addMargin',
        method: 'post',
        data,
    })
}

// 合约-股票-根据symbol获取合约详情信息
export const getStockContractDetailBySymbol = (symbol) => {
    return service({
        url: `/api/v1/co/spot/product/detail/${symbol}`,
        method: 'get',
    })
}

export const contractTradeHistoryExport = (data = {}) => {
    return service({
        url: `/api/v1/co/stock/order/record`,
        method: 'post',
        data: { lang: data?.lang ?? 'zh' },
        responseType: 'arraybuffer',
    })
}

// 获取订单簿价格精度
// isV2=true 时走合约 WS v2 的价格档位接口（GET /api/v1/futures/market/price-steps/{symbol}）
export const getStockContractOrderPriceScale = (params = {}) => {
    const { isV2, symbol, ...rest } = params

    if (isV2) {
        return service({
            url: `/api/v1/futures/market/price-steps/${symbol}`,
            method: 'get',
        })
    }

    return service({
        url: '/api/v1/co/orderbook/steps',
        method: 'get',
        params: { symbol, ...rest },
    })
}
// 获取体验金汇总
export const getTrialFundSummary = () => {
    return service({
        url: '/api/v1/welfare/trial-fund/summary',
        method: 'post',
    })
}

// 获取订单簿价格精度快照
// isV2=true 时走合约 WS v2 的订单簿快照接口（GET /api/v1/futures/market/orderbook/{symbol}）
export const getStockContractOrderPriceScaleSnapshot = (params = {}) => {
    const { isV2, symbol, coType, step, with_id, depth } = params

    if (isV2) {
        return service({
            url: `/api/v1/futures/market/orderbook/${symbol}`,
            method: 'get',
            params: { depth: depth ?? 100, with_id, step },
        })
    }

    return service({
        url: '/api/v1/co/orderbook/snapshot',
        method: 'get',
        params: { symbol, coType, step, with_id },
    })
}

// 合约最新成交快照（RWA / 币币共用）
export const getFuturesMarketTrades = (symbol, params) => {
    return service({
        url: `/api/v1/futures/market/trades/${symbol}`,
        method: 'get',
        params: { limit: 50, ...params },
    })
}

// 获取加密货币产品详情
export const getCryptoContractProductDetail = (data, params) => {
    return service({
        url: `/api/v1/crypto_coin/co/product/profile/${data}`,
        method: 'get',
        params,
    })
}

// 获取所有启用订单簿撮合的产品列表，支持按合约类型筛选 coType: 1-美股，2-港股，3-数字货币，0-全部
export const getFuturesStockOrderBookList = (data) => {
    return service({
        url: '/api/v1/futures/stock/product/order-book-list',
        method: 'post',
        data,
    })
}

// 合约手续费率预览
// coType: 1-RWA合约，2-港股合约，3-币币合约
export const futuresStockFeePreview = (data) => {
    return service({
        url: '/api/v1/futures/stock/order/fee/preview',
        method: 'post',
        data,
    })
}

// 合约 WS v2-获取历史 K 线（参数：symbol / interval / startTime / endTime / limit）
export const getFuturesKlineHistory = (params) => {
    return service({
        url: '/api/v1/futures/kline',
        method: 'get',
        params,
    })
}
