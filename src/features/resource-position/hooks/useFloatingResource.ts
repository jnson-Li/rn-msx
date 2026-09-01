import { useCallback, useRef, useState } from 'react'
import { useFocusEffect } from '@react-navigation/native'
import { useSelector } from 'react-redux'

import type { ResourcePage } from '../constants'
import { buildDisplayScopeKey } from '../services/resourceDisplayStore'
import { loadResourceBundle } from '../services/resourceRepository'
import { openResourceLink } from '../services/resourceRouter'
import {
    getDisplayState,
    hydrateDisplayState,
    updateDisplayState,
} from '../services/resourceRuntime'
import type { FloatingResource, ResourceViewer } from '../types'
import { selectFloating } from '../utils/popupSelector'
import useResourceViewer from './useResourceViewer'

/**
 * Tab 页右下角浮窗资源位。
 *
 * 同一页面同一时间只展示一个浮窗：按 sort 取第一个未被关闭的。
 * 关闭后的再次展示规则 MRD 里写的是「待 PM/Backend 明确」，
 * 这里先按「关闭即长期不再展示」处理，关闭状态随展示历史一起持久化。
 */
export const useFloatingResource = (page: ResourcePage) => {
    const { viewer, resolveViewer } = useResourceViewer()
    const userEmail = useSelector(
        (state: { user: { userInfo?: { email?: string } } }) => state.user.userInfo?.email || '',
    )
    const scopeKey = buildDisplayScopeKey(userEmail)

    const [floating, setFloating] = useState<FloatingResource | null>(null)
    const candidatesRef = useRef<FloatingResource[]>([])
    const floatingRef = useRef<FloatingResource | null>(null)

    floatingRef.current = floating

    // 补齐持卡状态后的 viewer，只由下面的 run() 写入。
    // 不能在渲染期同步回 viewer，否则关闭浮窗后重新选择会退回没有持卡状态的版本。
    // 登录态或 KYC 变化时 resolveViewer 的引用会变，focus effect 会重新解析一次。
    const viewerRef = useRef<ResourceViewer>(viewer)

    const evaluate = useCallback(() => {
        setFloating(
            selectFloating(candidatesRef.current, {
                page,
                now: Date.now(),
                viewer: viewerRef.current,
                state: getDisplayState(),
            }),
        )
    }, [page])

    useFocusEffect(
        useCallback(() => {
            let cancelled = false

            const run = async () => {
                await hydrateDisplayState(scopeKey)
                if (cancelled) return

                const bundle = await loadResourceBundle(page)
                if (cancelled) return

                // 持卡状态要在选择之前拿到，否则「仅 Xcard」的浮窗会被放给非持卡用户
                viewerRef.current = await resolveViewer(bundle.floatings)
                if (cancelled) return

                candidatesRef.current = bundle.floatings
                evaluate()
            }

            void run()

            return () => {
                cancelled = true
            }
        }, [evaluate, page, resolveViewer, scopeKey]),
    )

    const close = useCallback(() => {
        const current = floatingRef.current
        if (!current) return

        updateDisplayState((state) => ({
            ...state,
            floatingClosed: { ...state.floatingClosed, [current.id]: true },
        }))

        // 关掉一个之后可能还有下一个候选，重新选一次
        evaluate()
    }, [evaluate])

    const open = useCallback(() => {
        const current = floatingRef.current
        if (!current) return

        void openResourceLink(current.appUrl, current.name)
    }, [])

    return { floating, close, open }
}

export default useFloatingResource
