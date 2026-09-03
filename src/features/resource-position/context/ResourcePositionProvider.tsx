import { useEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'

import { buildDisplayScopeKey } from '../services/resourceDisplayStore'
import { invalidateResourceCache } from '../services/resourceRepository'
import { hydrateDisplayState } from '../services/resourceRuntime'

/**
 * 资源位控制器：不渲染任何 UI，只负责进程级的状态维护。
 *
 * 挂在 BottomTabs 的 fragment 里（与 GlobalIpRestrictionGuard 同一个位置），
 * 保证四个 Tab 页面的弹窗 hook 和首页浮窗共享同一份展示历史与列表缓存。
 */
const ResourcePositionProvider = () => {
    const { i18n } = useTranslation()
    const isLoggedIn = useSelector(
        (state: { user: { isLoggedIn: boolean } }) => state.user.isLoggedIn,
    )
    const userEmail = useSelector(
        (state: { user: { userInfo?: { email?: string } } }) => state.user.userInfo?.email || '',
    )

    // 展示历史按用户分片：「每个用户仅展示一次」是用户维度的规则，共用一份会串档
    const scopeKey = useMemo(() => buildDisplayScopeKey(userEmail), [userEmail])
    const previousLoggedInRef = useRef(isLoggedIn)
    const previousLanguageRef = useRef(i18n.language)

    useEffect(() => {
        void hydrateDisplayState(scopeKey)
    }, [scopeKey])

    // 登录态切换会改变后端下发的人群，列表必须重新拉。
    // 登出时不清历史：清了会让「每个用户仅展示一次」的弹窗在重新登录后复活。
    useEffect(() => {
        if (previousLoggedInRef.current === isLoggedIn) return

        previousLoggedInRef.current = isLoggedIn
        invalidateResourceCache()
    }, [isLoggedIn])

    // 多语言文案由接口按 my-stonks-lang 下发，切语言后缓存里的文案就过期了。
    // 首次挂载不清：本组件的 effect 晚于子页面的 focus effect，
    // 挂载即清会把首页刚拉到的配置丢掉，白白多打一次请求。
    useEffect(() => {
        if (previousLanguageRef.current === i18n.language) return

        previousLanguageRef.current = i18n.language
        invalidateResourceCache()
    }, [i18n.language])

    return null
}

export default ResourcePositionProvider
