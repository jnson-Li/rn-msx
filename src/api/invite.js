import service from '@/api/request.js'

// 获取邀请码（个人用户）
export const getInviteCode = () => {
    return service({
        url: `/api/v1/invitation/code`,
        method: 'get',
    })
}

// 获取邀请链接（代理用户）
export const getAgentInviteLink = () => {
    return service({
        url: `/api/v1/invitation-management/invite-link`,
        method: 'get',
    })
}

// 获取代理用户汇总数据
export const getAgentSummary = () => {
    return service({
        url: `/api/v1/invitation-management/agent-summary`,
        method: 'get',
    })
}

// 获取代理用户邀请用户明细列表（分页）
export const getInvitationRecords = (params) => {
    return service({
        url: `/api/v1/invitation-management/invitation-records`,
        method: 'get',
        params,
    })
}

// 获取代理用户团队邀请列表（分页）
export const getAgentTeamList = (data) => {
    return service({
        url: `/api/v1/invitation-management/agent-team-list`,
        method: 'post',
        data,
    })
}

// 获取个人用户邀请首页数据
export const getInvitationData = () => {
    return service({
        url: `/api/v1/invitation/data`,
        method: 'post',
    })
}

// 获取个人用户邀请用户明细列表（分页）
export const getInvitationDetails = (data) => {
    return service({
        url: `/api/v1/invitation/details`,
        method: 'post',
        data,
    })
}

// 获取个人用户手续费返佣记录（分页）
export const getCommissionRebate = (data) => {
    return service({
        url: `/api/v1/invitation/commission-rebate`,
        method: 'post',
        data,
    })
}

// 获取代理用户手续费返佣记录（分页）
export const getAgentCommissionRebate = (data) => {
    return service({
        url: `/api/v1/invitation-management/agent-commission-rebate`,
        method: 'post',
        data,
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

// 绑定邀请码
export const bindInviteCode = (data) => {
    return service({
        url: `/api/v1/binding/invite-code`,
        method: 'post',
        data,
    })
}
