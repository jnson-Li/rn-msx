import { useCallback, useMemo } from 'react'
import { useSelector } from 'react-redux'

import { RESOURCE_TARGET_USER } from '../constants'
import { resolveHasXcard } from '../services/xcardStatus'
import type { ResourceItem, ResourceViewer } from '../types'
import { toTimestamp } from '../utils/normalizeResource'

interface UserSliceShape {
    user: {
        isLoggedIn: boolean
        userInfo?: { kyc?: boolean; created_at?: string | number; email?: string }
    }
}

/**
 * 人群定向判定所需的当前用户信息。
 *
 * kyc 与 created_at 直接来自 profile（/api/v1/binding/profile）；
 * 持卡状态 profile 里没有，要单独问卡列表，所以它拿不到同步值 ——
 * 必须在选择弹窗之前 await 一次 resolveViewer()，否则首次进页面时
 * 持卡状态还是 null，「仅 Xcard」的弹窗会被放给非持卡用户。
 *
 * 入金历史（no_deposit）目前没有任何来源，判定不了，恒放行。
 */
export const useResourceViewer = () => {
    const isLoggedIn = useSelector((state: UserSliceShape) => state.user.isLoggedIn)
    const kyc = useSelector((state: UserSliceShape) => state.user.userInfo?.kyc)
    const createdAt = useSelector((state: UserSliceShape) => state.user.userInfo?.created_at)
    const email = useSelector((state: UserSliceShape) => state.user.userInfo?.email || '')

    const base = useMemo<ResourceViewer>(
        () => ({
            isLoggedIn: !!isLoggedIn,
            kycVerified: !!isLoggedIn && kyc === true,
            registeredAt: isLoggedIn ? toTimestamp(createdAt) : null,
            hasXcard: null,
        }),
        [isLoggedIn, kyc, createdAt],
    )

    /**
     * 补齐持卡状态。只有当列表里真的存在「按展示用户定向」的条目时才发请求，
     * 全量投放的情况下一次网络都不会多花；结果按用户缓存整个会话。
     */
    const resolveViewer = useCallback(
        async (items: ResourceItem[]): Promise<ResourceViewer> => {
            if (!base.isLoggedIn) return base

            const needsXcard = items.some((item) => item.targetUser !== RESOURCE_TARGET_USER.ALL)
            if (!needsXcard) return base

            const hasXcard = await resolveHasXcard(email || 'guest')
            return { ...base, hasXcard }
        },
        [base, email],
    )

    return { viewer: base, resolveViewer }
}

export default useResourceViewer
