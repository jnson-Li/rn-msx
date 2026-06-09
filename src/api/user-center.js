import service from '@/api/request.js'

export const getUserCenterConfig = () => {
    return service({
        url: '/api/v1/app/user-center/config',
        method: 'post',
    })
}
