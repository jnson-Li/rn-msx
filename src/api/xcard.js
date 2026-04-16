import service from '@/api/request.js'

// 获取卡片类型
export const getCardType = (data) => {
    return service({
        url: `/api/v1/xcard/card/type`,
        method: 'post',
        data,
    })
}
// 新 kyc认证
export const stockKycApply = (data) => {
    return service({
        url: `/api/v1/stock_kyc/apply`,
        method: 'post',
        data,
    })
}
// 新上传图片接口
export const stockKycNewUpload = (data) => {
    return service({
        url: `/api/v1/stock_kyc/new_upload`,
        method: 'post',
        data,
    })
}
// kyc状态查询
export const stockKycStatus = () => {
    return service({
        url: `/api/v1/stock_kyc/status`,
        method: 'get',
    })
}
// 获取卡片城市
export const getCardCitys = (data) => {
    return service({
        url: `/api/v1/xcard/card/citys`,
        method: 'post',
        data,
    })
}
// 创建持卡人
export const createCardHolder = (data) => {
    return service({
        url: `/api/v1/xcard/card/created/holder`,
        method: 'post',
        data,
    })
}
// 持卡人列表
export const getCardHolders = (data) => {
    return service({
        url: `/api/v1/xcard/card/holders`,
        method: 'post',
        data,
    })
}
// 创建卡
export const cardCreatedCard = (data) => {
    return service({
        url: `/api/v1/xcard/card/created/card`,
        method: 'post',
        data,
    })
}
// 卡列表
export const getCardList = (data) => {
    return service({
        url: `/api/v1/xcard/card/list`,
        method: 'post',
        data,
    })
}

// 获取划转信息
export const getTransferInfo = (data) => {
    return service({
        url: `/api/v1/xcard/transfer/data`,
        method: 'post',
        data,
    })
}

// 提交划转信息
export const submitTransferInfo = (data) => {
    return service({
        url: `/api/v1/xcard/transfer/sub`,
        method: 'post',
        data,
    })
}

// 获取划转记录
export const getTransferRecord = (data) => {
    return service({
        url: `/api/v1/xcard/transfer/page`,
        method: 'post',
        data,
    })
}
// xcard-获取充值信息
export const getRechargeData = (data) => {
    return service({
        url: `/api/v1/xcard/recharge/data`,
        method: 'post',
        data,
    })
}
// xcard-用户提交充值
export const rechargeUserSubmit = (data) => {
    return service({
        url: `/api/v1/xcard/recharge/submit`,
        method: 'post',
        data,
    })
}
// 物理卡激活
export const cardActive = (data) => {
    return service({
        url: `/api/v1/xcard/card/active`,
        method: 'post',
        data,
    })
}
// 获取持卡人详情
export const getCardHolderDetail = (data) => {
    return service({
        url: `/api/v1/xcard/card/holder/detail`,
        method: 'post',
        data,
    })
}
// 更新持卡人信息
export const updateCardHolder = (data) => {
    return service({
        url: `/api/v1/xcard/card/update/holder`,
        method: 'post',
        data,
    })
}
// 卡交易记录
export const cardOperationTransaction = (data) => {
    return service({
        url: `/api/v1/xcard/card/operation/transaction`,
        method: 'post',
        data,
    })
}

// 购卡记录
export const cardBuyRecord = (data) => {
    return service({
        url: `/api/v1/xcard/card/buy/record`,
        method: 'post',
        data,
    })
}
// 卡隐私信息
export const xcardCardPrivacy = (data) => {
    return service({
        url: `/api/v1/xcard/card/privacy`,
        method: 'post',
        data,
    })
}

// 卡置顶
export const cardTop = (data) => {
    return service({
        url: `/api/v1/xcard/card/top`,
        method: 'post',
        data,
    })
}

// 卡消费授权记录
export const xcardCardAuthTransaction = (data) => {
    return service({
        url: `/api/v1/xcard/card/auth/transaction`,
        method: 'post',
        data,
    })
}

// 卡冻结
export const cardFreeze = (data) => {
    return service({
        url: `/api/v1/xcard/card/freeze`,
        method: 'post',
        data,
    })
}

//卡详情信息
export const cardDetailInfo = (data) => {
    return service({
        url: `/api/v1/xcard/card/info`,
        method: 'post',
        data,
    })
}

// 充值费率
export const xcardRechargeRate = (data) => {
    return service({
        url: `/api/v1/xcard/recharge/accountInfo`,
        method: 'post',
        data,
    })
}
// 查询用户的持卡人状态，判断持卡人是否通过审核
export const xcardUserCardHolderStatus = (data) => {
    return service({
        url: `/api/v1/xcard/user/card-holder-status`,
        method: 'post',
        data,
    })
}
// 持卡人模版
export const xcardCardHolderTemplate = (data) => {
    return service({
        url: `/api/v1/xcard/card/holder/template`,
        method: 'post',
        data,
    })
}
// 获取卡号
export const getCardNumber = (data) => {
    return service({
        url: `/api/v1/xcard/card/CardNumber`,
        method: 'post',
        data,
    })
}
// 查询用户免费划转额度
export const xcardUserTransferQuota = (data) => {
    return service({
        url: `/api/v1/xcard/user/free-transfer-quota`,
        method: 'post',
        data,
    })
}
// 预计手续费
export const xcardTransferFee = (data) => {
    return service({
        url: `/api/v1/xcard/transfer/estimate-fee`,
        method: 'post',
        data,
    })
}

// 刷新登录时间
export const refreshLoginTime = (data) => {
    return service({
        url: `/api/v1/xcard/recharge/flushLoginTime`,
        method: 'post',
        data,
    })
}
