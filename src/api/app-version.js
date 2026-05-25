import service from '@/api/request.js'

export const checkAppVersion = () => {
    return service({
        url: '/api/v1/public/app/version/check',
        method: 'get',
    })
}
