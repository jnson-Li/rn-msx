import service from '@/api/request.js'

// 卡券中心列表（分页）
export const getCardCouponCenterList = (data) => {
    return service({
        url: '/api/v1/card-coupon/center/list',
        method: 'post',
        data,
    })
}

// 卡券中心激活
export const activateCardCoupon = (data) => {
    return service({
        url: '/api/v1/card-coupon/center/activate',
        method: 'post',
        data,
    })
}

// 卡券中心详情
export const getCardCouponCenterDetail = (data) => {
    return service({
        url: '/api/v1/card-coupon/center/detail',
        method: 'post',
        data,
    })
}

// 卡券中心卡券记录
export const getCardCouponCenterRecords = (data) => {
    return service({
        url: '/api/v1/card-coupon/center/records',
        method: 'post',
        data,
    })
}
