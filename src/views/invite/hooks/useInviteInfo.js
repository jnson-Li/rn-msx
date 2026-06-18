import { useCallback, useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { getInviteCode, getAgentInviteLink } from '@/api/invite'

export const buildInviteLink = (code) => {
    if (!code) return ''
    const basePath = process.env.EXPO_PUBLIC_VITE_API_PATH || ''
    return `${basePath}?code=${code}`
}

const parseAgentInviteCode = (data) => {
    if (!data) return ''
    if (typeof data === 'string') return data
    return data.invite_code ?? data.inviteCode ?? data.code ?? ''
}

export const useInviteInfo = () => {
    const userInfo = useSelector((state) => state.user.userInfo)
    const isAgentUser = userInfo?.user_type === 'agent'
    const [inviteCode, setInviteCode] = useState('')
    const [inviteLink, setInviteLink] = useState('')
    const [loading, setLoading] = useState(true)

    const fetchInviteInfo = useCallback(async () => {
        try {
            setLoading(true)

            const res = isAgentUser ? await getAgentInviteLink() : await getInviteCode()
            if (res?.extra?.code === 0 && res?.data) {
                const code = isAgentUser ? parseAgentInviteCode(res.data) : res.data
                setInviteCode(code)
                setInviteLink(buildInviteLink(code))
            }
        } catch (error) {
            console.error('获取邀请码失败:', error)
        } finally {
            setLoading(false)
        }
    }, [isAgentUser])

    useEffect(() => {
        fetchInviteInfo()
    }, [fetchInviteInfo])

    return { inviteCode, inviteLink, loading, isAgentUser, refetch: fetchInviteInfo }
}
