import service from '@/api/request'

export const registerBegin = (data: { deviceName: string }) => {
    return service({
        url: '/api/v1/passkey/register/begin',
        method: 'POST',
        data,
    })
}

export const registerFinish = (data: {
    id: string
    rawId: string
    type: string
    response: {
        clientDataJSON: string
        attestationObject: string
        transports?: string[]
    }
    authenticatorAttachment?: string
    clientExtensionResults?: Record<string, unknown>
}) => {
    return service({
        url: '/api/v1/passkey/register/finish',
        method: 'POST',
        data,
    })
}

export const loginBegin = (data: { email: string }) => {
    return service({
        url: '/api/v1/passkey/login/begin',
        method: 'POST',
        data,
    })
}

export const loginFinish = (data: {
    id: string
    rawId: string
    type: string
    response: {
        authenticatorData: string
        clientDataJSON: string
        signature: string
        userHandle?: string
    }
    deviceId?: string
}) => {
    return service({
        url: '/api/v1/passkey/login/finish',
        method: 'POST',
        data,
    })
}

export const passkeyList = () => {
    return service({
        url: '/api/v1/passkey/list',
        method: 'GET',
    })
}

export const renamePasskey = (data: { id: number; name: string }) => {
    return service({
        url: '/api/v1/passkey/rename',
        method: 'POST',
        data,
    })
}

export const deletePasskey = (data: { id: number }) => {
    return service({
        url: '/api/v1/passkey/delete',
        method: 'POST',
        data,
    })
}