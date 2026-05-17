import service from '@/api/request.js'

export const getAppSysConfig = () => {
    return service({
        url: '/api/v1/base/sysConfig/app',
        method: 'post',
    })
}

// 获取首页banner配置
export const getHomeBannerConfig = () => {
    return service({
        url: '/api/v1/home/banner/app',
        method: 'post',
    })
}
