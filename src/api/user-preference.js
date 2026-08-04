import service from '@/api/request.js'

export const updateUserPreference = (data) => {
    return service({
        url: '/api/v1/user/preference/update',
        method: 'post',
        data,
    })
}

/** 更新是否使用 MSX 抵扣手续费 */
export const updateMsxFeePreference = (data) => {
    return service({
        url: '/api/v1/user/preference/msx-fee',
        method: 'post',
        data,
    })
}
