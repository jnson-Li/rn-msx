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
// 发送邮箱验证码
export const versionSwitch = (data) => {
    return service({
        url: `/api/v1/public/version/switch`,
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
export const getUserProfile = () => {
    return service({
        url: `/api/v1/binding/profile`,
        method: 'get',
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
