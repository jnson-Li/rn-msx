import service from '@/api/request.js'

// 用户端获取所有分类
export const getMointClassifyPage = (data) => {
    return service({
        url: `/api/v1/m_point/classify/page`,
        method: 'post',
        data,
    })
}
// 用户端获取分类文章置顶列表
export const getMointClassifyPosition = (data) => {
    return service.post(
        'https://api9528mystks.mystonks.org/api/v1/m_point/classify/classify-position',
        data,
    )
}
// 用户端获取文章详情
export const getMointArticleDetail = (data) => {
    return service.post('https://api9528mystks.mystonks.org/api/v1/m_point/article/detail', data)
}
// 相关文章列表
export const getMointArticleRelated = (data) => {
    return service({
        url: `/api/v1/m_point/article/related`,
        method: 'post',
        data,
    })
}
// 用户端banner图
export const mPointBannerPage = (data) => {
    return service({
        url: `/api/v1/m_point/banner/page`,
        method: 'post',
        data,
    })
}
// 用户端精选文章列表
export const mPointSelectedArticle = (data) => {
    return service({
        url: `/api/v1/m_point/article/selected`,
        method: 'post',
        data,
    })
}
// 用户文章搜索
export const mPointArticleSearch = (data) => {
    return service({
        url: `/api/v1/m_point/article/search`,
        method: 'post',
        data,
    })
}
//用户端热门搜索列表
export const mPointArticleHotSearch = (data) => {
    return service({
        url: `/api/v1/m_point/article/hot-search`,
        method: 'post',
        data,
    })
}

//用户端分类文章列表
export const mPointClassifyArticles = (data) => {
    return service({
        url: `/api/v1/m_point/classify/classify-articles`,
        method: 'post',
        data,
    })
}
//首页市场快讯列表
export const mPointHomeMarketClassify = (data) => {
    return service({
        url: `/api/v1/m_point/classify/home-market-classify`,
        method: 'post',
        data,
    })
}
//市场快讯列表
export const mPointClassifyMarketClassifyPage = (data) => {
    return service({
        url: `/api/v1/m_point/classify/market-classify-page`,
        method: 'post',
        data,
    })
}
//市场情绪
export const mPointArticleMarketSentiment = (data) => {
    return service({
        url: `/api/v1/m_point/article/market-sentiment`,
        method: 'post',
        data,
    })
}
// 美股7姐妹
export const stockhomeHotUs = () => {
    return service({
        url: `/api/v1/stockhome/hot_us`,
        method: 'get',
    })
}

// 用户端-首页轮播图列表
export const getHomeBannerPage = (data) => {
    return service({
        url: `/api/v1/home/banner/page`,
        method: 'post',
        data,
    })
}
