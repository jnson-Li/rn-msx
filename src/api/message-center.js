import service from './request'

export const getNoticeList = (data) => {
    return service({
        url: '/api/v2/stat-msg/user/classify-list',
        method: 'POST',
        data,
    })
}

export const totalUnread = () => {
    return service({
        url: '/api/v2/stat-msg/total-unread',
        method: 'POST',
    })
}

export const getMessageListByPage = (data) => {
    return service({
        url: '/api/v2/stat-msg/page',
        method: 'POST',
        data,
    })
}

export const getMessageDetail = (data) => {
    return service({
        url: '/api/v2/stat-msg/detail',
        method: 'POST',
        data,
    })
}

export const getArticlDetail = (lang, uniqueId) => {
    return service({
        url: `/api/v1/help-center/article/detail`,
        method: 'POST',
        data: {
            lang,
            uniqueId,
        },
    })
}

export const markReadAll = (data) => {
    return service({
        url: '/api/v2/stat-msg/mark-read-all',
        method: 'POST',
        data,
    })
}

export const markNoticeClick = (data) => {
    return service({
        url: '/api/v2/stat-msg/click-record',
        method: 'POST',
        data,
    })
}