import service from '@/api/request.js'

/**
 * 获取服务端时间（毫秒）
 * GET /api/v1/system/time → { serverTime }
 */
export const getSystemTime = () => {
    return service({
        url: '/api/v1/system/time',
        method: 'get',
    })
}
