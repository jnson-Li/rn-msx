import service from '@/api/request.js'

// 获取邀请码
export const getInviteCode = () => {
    return service({
        url: `/api/v1/invitation/code`,
        method: 'get',
    })
}

// 获取邀请人列表
export const getInvitePersonList = () => {
    return service({
        url: `/api/v1/invitation/count`,
        method: 'get',
    })
}

// 推荐邀请
export const recommendInvite = (data) => {
    return service({
        url: `/api/v1/invitation/insert`,
        method: 'post',
        data,
    })
}

// 提现
export const withdrawInviteReward = (data) => {
    return service({
        url: `/api/v1/rebate/withdrawl`,
        method: 'post',
        data,
    })
}

// 获取提现记录
export const getWithdrawRecords = () => {
    return service({
        url: `/api/v1/rebate/withdrawl_record`,
        method: 'get',
    })
}

// 修改用户自定义返佣比例
export const updateCustomSpotRate = (data) => {
    return service({
        url: `/api/v1/rebate/custom-rate`,
        method: 'post',
        data,
    })
}
// 判断是否是邀请人
export const isInvitation = (given_id) => {
    return service({
        url: `/api/v1/invitation/is_invitation/${given_id}`,
        method: 'get',
    })
}

// 提交代理申请
export const submitAgentApplication = (data) => {
    return service({
        url: `/api/v1/agent-application/create`,
        method: 'post',
        data,
    })
}
