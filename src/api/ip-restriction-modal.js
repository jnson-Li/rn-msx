import service from '@/api/request.js'

/**
 * IP 限制弹窗总开关（新接口）。
 * TODO: 将 url / method / 解析字段与后端文档对齐。
 * @returns {Promise<boolean>} true：走地区判断；false：不展示弹窗
 */
export async function fetchIpRestrictionModalSwitch() {
    const res = await service({
        url: '/api/v1/xcard/user/v2/ip-restriction-modal-switch', // TODO
        method: 'post',
        data: {},
    })
    const payload = res?.data
    if (typeof payload === 'boolean') return payload
    if (payload && typeof payload === 'object') {
        const v = payload.enabled ?? payload.open ?? payload.show
        if (typeof v === 'boolean') return v
        if (v === 0 || v === 1) return v === 1
        if (typeof v === 'string') return v === '1' || v.toLowerCase() === 'true'
    }
    return false
}
