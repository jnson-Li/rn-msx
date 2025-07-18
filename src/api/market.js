import service from '@/api/request.js'
import { Get } from '@/api/request.js'

// 请求市场列表
export const getTokenList = (data) => {
    return service({
        url: `/api/v1/home/index/${data.chain}/${data.page}/${data.type || 1}`,
        // url: `/api/v1/home/index/501/1/1`,
        method: 'get',
    })
}

// 关注列表
export const authAttentionList = () => {
    return service({
        url: `/api/v1/token/followToken`,
        method: 'get',
    })
}

// 我的代币
export const myTokenList = (data) => {
    const caList = data
        .map((item) => item.ca)
        .join(',')
        .replace(/,$/, '')

    return service({
        url: `/api/token/myHolding/${caList}`,
        method: 'get',
    })
}

// 增加关注
export const addauthAttentionCheck = (data) => {
    return service({
        url: `/api/user_favorites/insert`,
        method: 'post',
        data,
    })
}
// 取消关注
export const delauthAttentionCheck = (data) => {
    return service({
        url: `/api/user_favorites/update`,
        method: 'post',
        data,
    })
}

// 搜索
export const search = (data) => {
    return service({
        url: `https://web3.okx.com/priapi/v2/wallet/search/unified`,
        method: 'post',
        data,
    })
}

// 获取首页轮播图片
export const getAllImageList = () => {
    return service({
        url: `/api/images`,
        method: 'get',
    })
}
