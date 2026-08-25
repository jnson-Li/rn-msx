import { useCallback, useMemo } from 'react'
import { useSelector } from 'react-redux'

import { RESOURCE_TARGET_USER, RESOURCE_USER_SUB_TYPE } from '../constants'
import { resolveHasDeposit, resolveHasXcard } from '../services/userSegmentStatus'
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
 * 持卡与入金状态 profile 里都没有，要各问一次列表接口，所以拿不到同步值 ——
 * 必须在选择弹窗之前 await 一次 resolveViewer()，否则首次进页面时
 * 这两项还是 null，「仅 Xcard」「未入金」的弹窗会被放给不该看到的人。
 *
 * 入金状态同理，走 /api/v1/stock_wallet/history/2 的充值记录。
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
            hasDeposit: null,
        }),
        [isLoggedIn, kyc, createdAt],
    )

    /**
     * 补齐持卡与入金状态。两项都只在列表里真的有对应定向的条目时才发请求 ——
     * 全量投放的情况下一次网络都不会多花；结果按用户缓存整个会话。
     */
    const resolveViewer = useCallback(
        async (items: ResourceItem[]): Promise<ResourceViewer> => {
            if (!base.isLoggedIn) return base

            const scope = email || 'guest'
            const needsXcard = items.some((item) => item.targetUser !== RESOURCE_TARGET_USER.ALL)
            const needsDeposit = items.some((item) =>
                item.userSubTypes.includes(RESOURCE_USER_SUB_TYPE.NO_DEPOSIT),
            )

            if (!needsXcard && !needsDeposit) return base

            const [hasXcard, hasDeposit] = await Promise.all([
                needsXcard ? resolveHasXcard(scope) : Promise.resolve(null),
                needsDeposit ? resolveHasDeposit(scope) : Promise.resolve(null),
            ])

            return { ...base, hasXcard, hasDeposit }
        },
        [base, email],
    )

    return { viewer: base, resolveViewer }
}

export default useResourceViewer
