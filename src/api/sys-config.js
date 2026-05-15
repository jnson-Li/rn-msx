import service from '@/api/request.js'

export const getAppSysConfig = () => {
    return service({
        url: '/api/v1/base/sysConfig/app',
        method: 'post',
    })
}
