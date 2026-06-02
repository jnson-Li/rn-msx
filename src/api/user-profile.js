import service from '@/api/request.js'

export const updateUserProfile = (data) => {
    return service({
        url: '/api/v1/user/profile/update',
        method: 'post',
        data,
    })
}

export const uploadAvatar = (data) => {
    return service({
        url: '/api/v1/user/profile/upload-avatar',
        method: 'post',
        data,
    })
}

export const confirmAvatar = (data) => {
    return service({
        url: '/api/v1/user/profile/confirm-avatar',
        method: 'post',
        data,
    })
}
