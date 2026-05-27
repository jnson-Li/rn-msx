import service from '@/api/request.js'

export const updateUserPreference = (data) => {
    return service({
        url: '/api/v1/user/preference/update',
        method: 'post',
        data,
    })
}
