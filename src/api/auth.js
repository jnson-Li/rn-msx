import service from '@/api/request.js'

// 请求签名Message
export const preauthGetMsg = (data) => {
    return service({
        url: `/api/v1/auth/getMsg?address=${data.address}&chainType=${data.chainType}`,
        method: 'get',
    })
}
// 验证签名
export const preauthVerifyMsg = (data) => {
    return service({
        url: `/api/v1/auth/verify`,
        method: 'post',
        data,
    })
}

// 发送邮箱验证码
export const sendEmailCode = (data) => {
    return service({
        url: `/api/v1/auth/email/send-code`,
        method: 'post',
        data,
    })
}

// 校验邮箱验证码
export const checkEmailCode = (data) => {
    return service({
        url: `/api/v1/auth/email/check-code`,
        method: 'post',
        data,
    })
}
// 发送邮箱验证码
export const versionSwitch = (data) => {
    return service({
        url: `/api/v1/public/version/switch`,
        method: 'post',
        data,
    })
}
// 发送登录邮箱验证码 v3
export const xcardUserV3SendLoginCode = (data) => {
    return service({
        url: `/api/v2/user/send-login-code`,
        method: 'post',
        data,
    })
}
// 发送注册邮箱验证码 v3
export const xcardUserV3SendRegisterCode = (data) => {
    return service({
        url: `/api/v2/user/send-email-code`,
        method: 'post',
        data,
    })
}

// 发送需要滑块验证的邮箱验证码
export const sendEmailCodeVerify = (data) => {
    return service({
        url: `/api/v2/user/send-email-code-verify`,
        method: 'post',
        data,
    })
}

// 设置/修改防钓鱼码
export const bindPhishingCode = (data) => {
    return service({
        url: `/api/v1/binding/phishing-code`,
        method: 'post',
        data,
    })
}
// 绑定邮箱
export const bindEmail = (data) => {
    return service({
        url: `/api/v1/binding/email`,
        method: 'post',
        data,
    })
}

// 邮箱登录
export const emailLogin = (data) => {
    return service({
        url: `/api/v1/auth/email/login`,
        method: 'post',
        data,
    })
}

// 邮箱注册
export const emailRegister = (data) => {
    return service({
        url: `/api/v1/auth/email/register`,
        method: 'post',
        data,
    })
}

// 获取用户信息
export const getUserProfile = ({ skipUnauthorizedLogout = false, authToken } = {}) => {
    return service({
        url: `/api/v1/binding/profile`,
        method: 'get',
        skipUnauthorizedLogout,
        authToken,
    })
}

// 换绑邮箱
export const changeEmail = (data) => {
    return service({
        url: `/api/v1/binding/change-email`,
        method: 'post',
        data,
    })
}

// 开启2FA
export const enable2FA = (data) => {
    return service({
        url: `/api/v1/2fa/enable`,
        method: 'post',
        data,
    })
}
// 设置2FA
export const setup2FA = (data) => {
    return service({
        url: `/api/v1/2fa/setup`,
        method: 'post',
        data,
    })
}

// 关闭2FA
export const disable2FA = (data) => {
    return service({
        url: `/api/v1/2fa/disable`,
        method: 'post',
        data,
    })
}

// 注册
export const xcardUserRegister = (data) => {
    return service({
        url: `/api/v1/xcard/user/register`,
        method: 'post',
        data,
    })
}
// 注册v2
export const xcardUserRegisterV2 = (data) => {
    return service({
        url: `/api/v1/xcard/user/v3/register`,
        method: 'post',
        data,
    })
}
// 登陆
export const xcardUserLogin = (data) => {
    return service({
        url: `/api/v1/xcard/user/login`,
        method: 'post',
        data,
    })
}
// 登陆V2
export const xcardUserLoginV2 = (data) => {
    return service({
        url: `/api/v1/xcard/user/v3/login`,
        method: 'post',
        data,
    })
}
// 登陆验证密码
export const xcardUserLoginV2VerifyPassword = (data) => {
    return service({
        url: `/api/v1/xcard/user/v3/check-pwd`,
        method: 'post',
        data,
    })
}

// 重置2FA
export const replace2FA = (data) => {
    return service({
        url: `/api/v1/2fa/xcard/rebind`,
        method: 'post',
        data,
    })
}
// 解绑2FA
export const unbind2FA = (data) => {
    return service({
        url: `/api/v1/2fa/xcard/disable`,
        method: 'post',
        data,
    })
}
// 验证器丢失申请解绑2FA
export const disableLost2FA = (data) => {
    return service({
        url: `/api/v1/2fa/disable-lost`,
        method: 'post',
        data,
    })
}
// 撤销验证器丢失解绑申请
export const cancelDisableLost2FA = () => {
    return service({
        url: `/api/v1/2fa/disable-lost/cancel`,
        method: 'post',
        data: {},
    })
}
export const togglePayPassword = (data) => {
    return service({
        url: `/api/v1/trade-pwd/toggle`,
        method: 'post',
        data,
    })
}
// 设置交易密码
export const setPayPassword = (data) => {
    return service({
        url: `/api/v1/trade-pwd/set`,
        method: 'post',
        data,
    })
}
// 修改交易密码
export const changePayPassword2FaAPI = (data) => {
    return service({
        url: `/api/v1/trade-pwd/verify-2fa`,
        method: 'post',
        data,
    })
}
// 修改交易密码
export const changePayPasswordAPI = (data) => {
    return service({
        url: `/api/v1/trade-pwd/change`,
        method: 'post',
        data,
    })
}

// 修改登录密码
export const changeLoginPasswordAPI = (data) => {
    return service({
        url: `/api/v1/xcard/user/change-password`,
        method: 'post',
        data,
    })
}
// 修改登录密码
export const resetLoginPasswordAPI = (data) => {
    return service({
        url: `/api/v1/xcard/user/reset-password`,
        method: 'post',
        data,
    })
}

// 修改卡片PIN码发送OTP
export const changeCardPinOTP = (data) => {
    return service({
        url: `/api/v1/xcard/card/send/otp`,
        method: 'post',
        data,
    })
}
// 修改卡片PIN码
export const changeCardPin = (data) => {
    return service({
        url: `/api/v1/xcard/card/revise/pin`,
        method: 'post',
        data,
    })
}
// 设置免PIN支付限额
export const noPinLimit = (data) => {
    return service({
        url: `/api/v1/xcard/card/no-pin-limit`,
        method: 'post',
        data,
    })
}
// 获取免PIN支付限额信息
export const getNoPinLimitInfo = (data) => {
    return service({
        url: `/api/v1/xcard/card/no-pin-limit-info`,
        method: 'post',
        data,
    })
}
// 获取用户类型
export const getUserType = (data) => {
    return service({
        url: `/api/v1/xcard/user/check-user-type`,
        method: 'post',
        data,
    })
}
// 设置登录密码
export const setLoginPassword = (data) => {
    return service({
        url: `/api/v1/xcard/user/v2/setpwd-login`,
        method: 'post',
        data,
    })
}
// 获取客服 Token（Intercom JWT）
export const getServiceToken = () => {
    return service({
        url: `/api/v1/auth/service/token`,
        method: 'post',
    })
}

/** Sumsub WebSDK access token（POST /api/v1/sumsub/kyc/genToken） */
export const sumsubKycGenToken = (data = {}) => {
    return service({
        url: `/api/v1/sumsub/kyc/genToken`,
        method: 'post',
        data,
    })
}

/** 查询当前用户 Sumsub KYC 是否已通过 */
export const sumsubKycStatus = () => {
    return service({
        url: `/api/v1/stock_kyc/status`,
        method: 'get',
    })
}
/** 查询当前用户 Sumsub KYC 是否已通过 v2 */
export const sumsubKycStatusV2 = () => {
    return service({
        url: `/api/v2/stock_kyc/status`,
        method: 'get',
    })
}
export const userStatusKYC = () => {
    return service({
        url: `/api/v2/stock_kyc/userStatus`,
        method: 'get',
    })
}

// 退出登录
export const logout = () => {
    return service({
        url: `/api/v1/auth/logout`,
        method: 'post',
    })
}

// 退出指定设备
export const logoutDevice = (data) => {
    return service({
        url: `/api/v1/auth/logout/device`,
        method: 'post',
        data,
    })
}

// 记录账户活动
export const recordAccountActivity = (data) => {
    return service({
        url: `/api/v1/user/account-activity/record`,
        method: 'post',
        data,
    })
}

// 获取登录历史列表
export const getLoginHistoryList = (data) => {
    return service({
        url: `/api/v1/user/account-activity/login-list`,
        method: 'post',
        data,
    })
}

// 获取安全操作历史列表
export const getSecurityHistoryList = (data) => {
    return service({
        url: `/api/v1/user/account-activity/security-list`,
        method: 'post',
        data,
    })
}

// 获取已登录设备列表
export const getLoggedInDevices = () => {
    return service({
        url: `/api/v1/user/account-activity/logged-in-devices`,
        method: 'get',
    })
}

// 获取已退出设备列表（分页）
export const getLoggedOutDevices = (data) => {
    return service({
        url: `/api/v1/user/account-activity/logged-out-devices`,
        method: 'post',
        data,
    })
}
