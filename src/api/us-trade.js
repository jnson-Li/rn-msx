import service from '@/api/request.js'
import { notifyFavoriteAdded, notifyFavoriteRemoved } from '@/utils/notifyFavoriteChanged'
import { toCryptoSpotProfileSymbol } from '@/utils/marketCryptoSpotSymbol'
import { objToUrl } from '@/utils/utils.js'
// 获取美国股票列表数据
export const queryUsStocksList = (data) => {
    const params = { ...data }
    delete params.page
    delete params.pageSize

    // let url = `/api/v1/stockhome/home/${data.page}/${data.pageSize}`
    let url = `/api/v1/stockhome/home/${data.page}/${data.pageSize}${objToUrl(params)}`
    return service({
        url: url,
        method: 'get',
    })
}

// encodeURIComponent
// 获取个股详情数据
export const queryUsStocksDetail = (data, params) => {
    return service({
        url: `/api/v1/stockhome/detail/${data}`,
        method: 'get',
        params: params,
    })
}
// 获取启用订单簿撮合（v2）的现货产品列表；默认不传 type
export const getStockProductOrderBookList = (data = {}) => {
    return service({
        url: '/api/v1/stock/product/order-book-list',
        method: 'post',
        data,
    })
}

// 获取现货订单簿价格步进（档位）
export const getStockMarketPriceSteps = (symbol) => {
    return service({
        url: `/api/v1/stock/market/price-steps/${symbol}`,
        method: 'get',
    })
}

// 获取现货订单簿快照深度
export const getStockMarketOrderbook = (symbol, params) => {
    return service({
        url: `/api/v1/stock/market/orderbook/${symbol}`,
        method: 'get',
        params,
    })
}

// 现货最新成交快照（RWA / 数字货币共用）
export const getStockMarketTrades = (symbol, params) => {
    return service({
        url: `/api/v1/stock/market/trades/${symbol}`,
        method: 'get',
        params: { limit: 50, ...params },
    })
}

// 现货 24h ticker（数字货币现货：WS 未推时作顶栏/盘口 mid 兜底价，取 data.close）
export const getStockMarketTicker = (symbol) => {
    return service({
        url: `/api/v1/stock/market/ticker/${symbol}`,
        method: 'get',
    })
}

// 历史K线（新接口，升序返回，时间从早到晚）
// params: { symbol, interval, startTime?, endTime?, limit? }
// interval: 1m,3m,5m,15m,30m,1h,2h,4h,6h,8h,12h,1d,3d,1w,1mo
export const getKlineHistory = (params) => {
    return service({
        url: `/api/v1/kline`,
        method: 'get',
        params,
    })
}

// 获取美股加密货币详情数据
export const queryUsCryptoDetail = (data, params) => {
    return service({
        url: `/api/v1/crypto_coin/spot/product/detail/${data}`,
        method: 'get',
        params: params,
    })
}
// 获取加密货币产品详情(现货)
export const queryUsCryptoProductDetail = (data, params) => {
    // 仅本接口 path 需要带 USDT；页面其它 symbol 用法不受影响
    const profileSymbol = toCryptoSpotProfileSymbol(data)
    return service({
        url: `/api/v1/crypto_coin/spot/product/profile/${profileSymbol}`,
        method: 'get',
        params: params,
    })
}
// 美股交易
export const stockTrade = (data) => {
    return service({
        url: `/api/v1/stock/trade`,
        method: 'post',
        data,
    })
}

// 现货手续费率预览（无传参）
export const stockFeePreview = () => {
    return service({
        url: `/api/v1/stock/fee/preview`,
        method: 'post',
    })
}
// 历史订单列表
export const stockHisOrders = (data) => {
    return service({
        url: `/api/v1/stock/hisOrders`,
        method: 'post',
        data,
    })
}
// 历史委托列表
export const stockHisLimitOrders = (data) => {
    return service({
        url: `/api/v1/stock/hisLimitOrders`,
        method: 'post',
        data,
    })
}
// 限价订单列表
export const stockLimitOrders = (data) => {
    return service({
        url: `/api/v1/stock/limitOrders`,
        method: 'post',
        data,
    })
}
// 撤单
export const stockCancel = (data) => {
    return service({
        url: `/api/v1/stock/cancel`,
        method: 'post',
        data,
    })
}

// 用户-可提现金额查询
export const coAcctUsdBalance = (data) => {
    return service({
        url: `/api/v1/co/acct/usdBalance`,
        method: 'post',
        data,
    })
}

// 我的持仓
export const stockMyAcctPos = (data) => {
    return service({
        url: `/api/v1/stock/myAcctList`,
        method: 'post',
        data,
    })
}

/**
 * 现货账户持仓（`/api/v1/stock/myAcctPos`）
 * @param {Object} data - 分页等；`use`：1 资产；2 详情（交易账户列表等明细场景传 2）
 */
export const stockMySpotPos = (data) => {
    return service({
        url: `/api/v1/stock/myAcctPos`,
        method: 'post',
        data,
    })
}

// 获取用户的充币地址
export const getDepositAddress = () => {
    return service({
        url: `/api/v1/stock_wallet/chargeaddress`,
        method: 'get',
    })
}

// 用户提币
export const stockWithdraw = (data) => {
    return service({
        url: `/api/v1/withdraw/create`,
        method: 'post',
        data,
    })
}

// 获取不可用余额详情
export const getUnavailableBalanceInfo = (params = {}) => {
    return service({
        url: `/api/v1/stock_wallet/unavailable_balance`,
        method: 'get',
        params,
    })
}

// 内部转账（account 为邮箱 / UID / 钱包地址，to_uid 为解析出的收款人）
export const internalTransferPost = (data) => {
    return service({
        url: `/api/v1/int_trf/fundTransfer`,
        method: 'post',
        data,
    })
}

// 查询提现地址是否为平台内部地址
export const checkWithdrawInternalAddress = (data) => {
    return service({
        url: `/api/v1/int_trf/address/user/info`,
        method: 'get',
        params: {
            address: data.address,
        },
    })
}

// 查询内部转账收款人（email 或 uid）
export const queryInternalTransferReceiver = (data) => {
    return service({
        url: `/api/v1/int_trf/user/info`,
        method: 'get',
        params: {
            account: data.account,
        },
    })
}

export const getInternalTransferRecord = (data) => {
    return service({
        url: `/api/v1/int_trf/page`,
        method: 'post',
        data,
    })
}

// 获取用户的充币和提币记录
export const getDepositWithdrawRecord = (data) => {
    const { type, pageIndex, pageSize, ...rest } = data || {}
    return service({
        url: `/api/v1/stock_wallet/history/${type}`,
        method: 'get',
        params: {
            pageIndex,
            pageSize,
            ...rest,
        },
    })
}

// kyc用户认证上传接口
export const stockKycUpload = (data) => {
    return service({
        url: `/api/v1/stock_kyc/upload`,
        method: 'post',
        data,
    })
}

// kyc用户认证上传接口
export const queryKycStatus = () => {
    return service({
        url: `/api/v1/stock_kyc/status`,
        method: 'get',
    })
}
// 是否可以交易
export const isTrade = () => {
    return service({
        url: `/api/v1/stock/isTrade`,
        method: 'get',
    })
}
// 最新成交
export const stockhomeTradesLatest = (symbol) => {
    return service({
        url: `/api/v1/stockhome/trades/latest?symbol=${encodeURIComponent(symbol)}`,
        method: 'get',
    })
}
// K线数据
export const stockhomeKline = (data) => {
    return service({
        url: `/api/v1/stockhome/kline${objToUrl(data)}`,
        method: 'get',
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
        if (res?.extra?.code === 0 && !params?.silent) {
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
        if (res?.extra?.code === 0 && !params?.silent) {
            notifyFavoriteRemoved(params?.symbol)
        }

        return res
    })
}
// 获取收藏列表
export const favoriteList = (data) => {
    return service({
        url: `/api/v1/favorite/list`,
        method: 'get',
    })
}
// 检查指定股票是否在用户的收藏列表中
export const favoriteCheck = (params) => {
    return service({
        url: `/api/v1/favorite/check/${params.symbol}/${params.type}`,
        method: 'get',
    })
}

// 历史k线接口
export const stockhomeNewKline = (data) => {
    return service({
        url: `/api/stockhome/newKline`,
        method: 'post',
        data,
    })
}
// 查看除息日历（支持分页）
export const stockhomeStockEvent = (params = {}) => {
    return service({
        url: `/api/v1/stock_wallet/stock_event`,
        method: 'get',
        params,
    })
}

// 分红日历 - 公司行为列表（分红 / 除权）
// type: 1-未登记 2-已登记
export const getCorporateActions = (data) => {
    return service({
        url: `/api/v1/us-stocks/corporate-actions`,
        method: 'post',
        data,
    })
}

// 首页RWA信息
export const getStockhomeRankingStat = () => {
    return service({
        url: `/api/v1/stockhome/ranking_stat`,
        method: 'get',
    })
}

// 获取资产
export const getStockhomeAssets = (data) => {
    return service({
        url: `/api/v1/stock_wallet/total_asset?days=${data.days}`,
        method: 'get',
    })
}

export const getKLineData = (data) => {
    return service({
        url: `/api/v1/stockhome/newKline`,
        method: 'post',
        data,
    })

    // return service.post('https://api9528mystks.mystonks.org/api/v1/stockhome/newKline', data)
}

// RWA 数据
export const getRwaData = (params) => {
    return service({
        url: `/api/v1/stockhome/market_board`,
        method: 'get',
        params: {
            tab: params.tab || 'hot',
            product: 1, // 1=RWA现货，2=美港股合约，3=币币合约，4=全部
            limit: 1000,
        },
    })
}

const normalizeExportLang = (lang) =>
    String(lang || '')
        .toLowerCase()
        .startsWith('zh')
        ? 'zh'
        : 'en'

// 历史成交导出（xlsx）
export const stockOrderRecordExport = (data = {}) => {
    const lang = normalizeExportLang(data?.lang)
    return service({
        url: `/api/v1/stock/order/record`,
        method: 'post',
        data: { lang },
        responseType: 'arraybuffer',
    })
}

// 股票概况/财务详情（包含 overview / income_statements / balance_sheets / cash_flow_statements）
export const queryStockExtInfo = (data) => {
    return service({
        url: `/api/v1/stonks_ext/stock/info`,
        method: 'post',
        data,
    })
}

// 股票新闻列表
export const queryStockNewsList = (data) => {
    return service({
        url: `/api/v1/stonks_ext/stock/news/list`,
        method: 'post',
        data,
    })
}

// 股票新闻详情
export const queryStockNewsDetail = (data) => {
    return service({
        url: `/api/v1/stonks_ext/stock/news/detail`,
        method: 'post',
        data,
    })
}

// 合约新闻列表
export const queryContractStockNewsList = (data) => {
    return service({
        url: `/api/v1/stonks_ext/co/stock/news/list`,
        method: 'post',
        data,
    })
}

// 合约新闻详情
export const queryContractStockNewsDetail = (data) => {
    return service({
        url: `/api/v1/stonks_ext/co/stock/news/detail`,
        method: 'post',
        data,
    })
}

/**
 * 批量查询标的开盘状态（列表倒计时卸载用）
 * body: { list: [{ type, symbolType, symbolCode }] }
 * openStatus: 1 已开盘 / 2 未开盘
 */
export const queryStockhomeOpenStatusInfo = (data) => {
    return service({
        url: `/api/v1/stockhome/openstatus/info`,
        method: 'post',
        data,
    })
}
