import service from '@/api/request.js'

export const getAnnouncementPage = (data) => {
    return service({
        url: '/api/v1/help-center/article/list',
        method: 'post',
        data,
    })
}

export const getAnnouncementDetail = (data) => {
    return service({
        url: '/api/v1/help-center/article/detail',
        method: 'post',
        data,
    })
}

/** 
 * 首页顶部的banner后台配置为app://navigate/AnnouncementDetails?id=802
 * 还是走v1版本，传id，不需要classkey
 * 和首页底部的公告不一样，底部公告走help-center/article/detail，传uniqueId
*/
export const getLegacyAnnouncementDetail = (data) => {
    return service({
        url: '/api/v1/stat-msg/detail',
        method: 'post',
        data,
    })
}
