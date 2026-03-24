import service from '@/api/request.js'

export const getAnnouncementPage = (data) => {
    return service({
        url: '/api/v1/stat-msg/page',
        method: 'post',
        data,
    })
}

export const getAnnouncementDetail = (data) => {
    return service({
        url: '/api/v1/stat-msg/detail',
        method: 'post',
        data,
    })
}
