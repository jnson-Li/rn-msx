import service from '@/api/request.js'

// 获取 IPO 产品列表
export const getIpoProductList = (data) => {
    return service({
        url: '/api/v1/ipo/product/list',
        method: 'post',
        data,
    })
}

// 获取 IPO 产品详情
export const getIpoProductDetail = (data) => {
    return service({
        url: '/api/v1/ipo/product/detail',
        method: 'post',
        data,
    })
}

// 获取 IPO 产品估值信息
export const getIpoValuationData = (data) => {
    return service({
        url: '/api/v1/ipo/valuation/data',
        method: 'post',
        data,
    })
}

// 获取我的申购信息（余额、可用额度、最小申购额）
export const getIpoAssetSubData = (data) => {
    return service({
        url: '/api/v1/ipo/asset/sub/data',
        method: 'post',
        data,
    })
}

// 获取我的已购信息
export const getIpoAssetPurchasedData = (data) => {
    return service({
        url: '/api/v1/ipo/asset/purchased/data',
        method: 'post',
        data,
    })
}

// 获取我的认购列表
export const getIpoAssetMySubList = (data) => {
    return service({
        url: '/api/v1/ipo/asset/mySubList',
        method: 'post',
        data,
    })
}

// 获取我的赎回信息
export const getIpoAssetRansomData = (data) => {
    return service({
        url: '/api/v1/ipo/asset/ransom/data',
        method: 'post',
        data,
    })
}

// 赎回
export const postIpoAssetRansom = (data) => {
    return service({
        url: '/api/v1/ipo/asset/ransom',
        method: 'post',
        data,
    })
}

// 申购
export const postIpoAssetSubscribe = (data) => {
    return service({
        url: '/api/v1/ipo/asset/subscribe',
        method: 'post',
        data,
    })
}

// 获取我的资产列表
export const getIpoMyAsset = (data = {}) => {
    return service({
        url: '/api/v1/ipo/asset/myAsset',
        method: 'post',
        data,
    })
}

// 获取我的申购记录列表
export const getIpoSubscribeRecordList = (params = {}) => {
    return service({
        url: '/api/v1/ipo/asset/subscription/list',
        method: 'get',
        params: {
            status: 0,
            ...params,
        },
    })
}

// 获取 IPO 订单详情
export const getIpoOrderInfo = (params = {}) => {
    return service({
        url: '/api/v1/ipo/asset/order/info',
        method: 'get',
        params,
    })
}

// 获取我的赎回记录列表
export const getIpoRedeemRecordList = (params = {}) => {
    return service({
        url: '/api/v1/ipo/asset/redemption/list',
        method: 'get',
        params: {
            status: 0,
            ...params,
        },
    })
}
