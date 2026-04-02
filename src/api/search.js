import service from '@/api/request.js'

export const searchAll = (data) => {
    return service({
        url: '/api/v1/search/all',
        method: 'post',
        data,
    })
}

export const getSearchHotList = () => {
    return service({
        url: '/api/v1/search/hot',
        method: 'post',
    })
}

export const getSearchHint = () => {
    return service({
        url: '/api/v1/search/hint',
        method: 'post',
    })
}
