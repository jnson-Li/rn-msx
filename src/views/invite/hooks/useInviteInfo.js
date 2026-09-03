import { useCallback, useEffect, useState } from 'react'
import { useIsFocused } from '@react-navigation/native'
import { getUserProfile } from '@/api/auth'
import { getInviteCode, getAgentInviteLink } from '@/api/invite'

const getInviteBaseUrl = () => process.env.EXPO_PUBLIC_VITE_URL || ''

export const buildInviteLink = (code) => {
    if (!code) return ''
    const baseUrl = getInviteBaseUrl().replace(/\/+$/, '')
    if (!baseUrl) return ''
    return `${baseUrl}?code=${code}`
}

const parseAgentInviteCode = (data) => {
    if (!data) return ''
    if (typeof data === 'string') return data
    return data.invite_code ?? data.inviteCode ?? data.code ?? ''
}

export const useInviteInfo = () => {
    const isFocused = useIsFocused()
    const [isAgentUser, setIsAgentUser] = useState(false)
    const [identityResolved, setIdentityResolved] = useState(false)
    const [inviteCode, setInviteCode] = useState('')
    const [inviteLink, setInviteLink] = useState('')
    const [loading, setLoading] = useState(true)

    const fetchInviteInfo = useCallback(async () => {
        try {
            setLoading(true)
            setIdentityResolved(false)

            const profileRes = await getUserProfile()
            const agent =
                profileRes?.extra?.code === 0 && profileRes?.data?.user_type === 'agent'
            setIsAgentUser(agent)
            setIdentityResolved(true)

            const res = agent ? await getAgentInviteLink() : await getInviteCode()
            if (res?.extra?.code === 0 && res?.data) {
                const code = agent ? parseAgentInviteCode(res.data) : res.data
                setInviteCode(code)
                setInviteLink(buildInviteLink(code))
            } else {
                setInviteCode('')
                setInviteLink('')
            }
        } catch (error) {
            console.error('获取邀请信息失败:', error)
            setIsAgentUser(false)
            setIdentityResolved(true)
            setInviteCode('')
            setInviteLink('')
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        if (!isFocused) return
        fetchInviteInfo()
    }, [isFocused, fetchInviteInfo])

    return {
        inviteCode,
        inviteLink,
        loading,
        isAgentUser,
        identityResolved,
        refetch: fetchInviteInfo,
    }
}
