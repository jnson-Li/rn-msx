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
