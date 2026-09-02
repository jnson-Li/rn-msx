import { useCallback, useRef } from 'react'
import type { ReactNode } from 'react'
import { useFocusEffect } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'

import { reportPopupShown } from '@/api/resource-position'
import { useAppVersionGate } from '@/components/AppVersionGate'
import { useModalStack } from '@/components/ModalStackProvider'
import { waitForNativeModalSlot } from '@/utils/nativeModalCoordinator'

import ResourcePopupContent from '../components/ResourcePopupContent'
import {
    POPUP_FREQUENCY_TYPE,
    RESOURCE_POPUP_MODAL_ID,
    RESOURCE_POPUP_MODAL_PRIORITY,
} from '../constants'
import type { ResourcePage } from '../constants'
import type { PopupResource } from '../types'
import { buildDisplayScopeKey } from '../services/resourceDisplayStore'
import { loadResourceBundle } from '../services/resourceRepository'
import { openResourceLink } from '../services/resourceRouter'
import { hydrateDisplayState, updateDisplayState } from '../services/resourceRuntime'
import { resolveLocalizedText } from '../utils/localizedText'
import { pruneDisplayState, recordPopupShown, selectPopup } from '../utils/popupSelector'
import { hasRenderableContent } from '../utils/resourceMatching'
import usePopupImpression from './usePopupImpression'
import useResourceViewer from './useResourceViewer'

/**
 * ModalStackProvider 是 JS 文件，createContext(null) 让 TS 推不出它的形状，
 * 这里按它的实际契约声明一次（components/ModalStackProvider.jsx）。
 */
interface ModalStackApi {
    showModal: (modal: {
        id: string
        priority?: number
        closable?: boolean
        onClose?: () => void
        content: ReactNode
    }) => void
    hideModal: (id: string) => void
    /** 当前栈顶弹窗 id；栈里非栈顶的弹窗会被上层遮罩盖住，等于没展示 */
    topModalId: string | null
}

/**
 * 页面弹窗资源位。
 *
 * 在四个 Tab 页面（首页 / 交易 / 行情 / 资产）的组件体里调用一次即可：
 *   useResourcePopup(RESOURCE_PAGE.HOME)
 *
 * 用 useFocusEffect 而不是 useEffect：底部 Tab 页面挂载后不会卸载
 * （Tab.Navigator 上的 lazy 只影响首次渲染），useEffect(…, []) 一个会话只跑一次，
 * 表达不了 MRD 的「每次进入页面」。
 */
export const useResourcePopup = (page: ResourcePage) => {
    const { i18n } = useTranslation()
    const { showModal, hideModal, topModalId } = useModalStack() as unknown as ModalStackApi
    const { forceUpgradeVisible } = useAppVersionGate()
    const { viewer, resolveViewer } = useResourceViewer()
    const userEmail = useSelector(
        (state: { user: { userInfo?: { email?: string } } }) => state.user.userInfo?.email || '',
    )
    const theme = useSelector((state: { user: { theme: string } }) => state.user.theme)
    const scopeKey = buildDisplayScopeKey(userEmail)

    // 选中但尚未确认曝光的弹窗。频控只有在 usePopupImpression 判定「真的看见了」之后才写入
    const pendingRef = useRef<{
        popup: PopupResource
        now: number
        resetCycle: boolean
        cycleMemberIds: string[]
    } | null>(null)

    const { commit, arm } = usePopupImpression({
        modalId: RESOURCE_POPUP_MODAL_ID,
        topModalId,
        onImpression: () => {
            const pending = pendingRef.current
            if (!pending) return
            pendingRef.current = null

            // MRD 3.5 第 14 步：实际展示成功后才写展示历史
            updateDisplayState((current) =>
                recordPopupShown(
                    current,
                    pending.popup,
                    pending.now,
                    pending.resetCycle,
                    pending.cycleMemberIds,
                ),
            )

            // 「每 N 分钟」「每用户一次」的频控要跨设备生效，展示后回报给后端。
            // 未登录用户没有身份可记，只靠本地历史。
            if (
                viewer.isLoggedIn &&
                pending.popup.frequencyType !== POPUP_FREQUENCY_TYPE.EVERY_ENTER
            ) {
                void reportPopupShown(pending.popup.id)
                    .then((response) => {
                        // request.js 只在 401 和网络层错误时 reject，业务码是 resolve 出来的。
                        // 不显式看一眼 code，像 popup_id 类型不对（2001）这种会彻底静默 ——
                        // 这个回报是跨设备频控的唯一来源，失败了必须留下痕迹
                        const extra = (
                            response as { extra?: { code?: number; msg?: string } } | undefined
                        )?.extra

                        if (extra?.code !== 0) {
                            console.warn(
                                '[resource-position] 弹窗曝光回报被服务端拒绝',
                                pending.popup.id,
                                extra?.code,
                                extra?.msg,
                            )
                        }
                    })
                    .catch((error) => {
                        console.warn(
                            '[resource-position] 弹窗曝光回报失败',
                            pending.popup.id,
                            error,
                        )
                    })
            }
        },
    })

    useFocusEffect(
        useCallback(() => {
            let cancelled = false

            const run = async () => {
                // 强制升级弹窗盖在上层时，资源位弹窗会渲染在下面且不可点击，
                // 这时候展示等于白白消耗一次曝光，直接跳过
                if (forceUpgradeVisible) return

                await hydrateDisplayState(scopeKey)
                if (cancelled) return

                const bundle = await loadResourceBundle(page)
                if (cancelled || bundle.popups.length === 0) return

                const now = Date.now()
                // 已下架资源的历史会一直留在本地，拿到新列表时顺手裁一次
                const state = updateDisplayState((current) =>
                    pruneDisplayState(
                        current,
                        bundle.popups.map((item) => item.id),
                    ),
                )

                // 当前语言下没有图也没有文案的弹窗直接排除：
                // 让它进入选择流程会白白消耗一次曝光，并把后面的弹窗一起挡在频控外
                const renderable = bundle.popups.filter((item) =>
                    hasRenderableContent(item, theme === 'dark', i18n.language),
                )

                // 持卡状态要在选择之前拿到，否则「仅 Xcard」的弹窗会被放给非持卡用户
                const resolvedViewer = await resolveViewer(renderable)
                if (cancelled) return

                const { popup, resetCycle, cycleMemberIds } = selectPopup(renderable, {
                    page,
                    now,
                    viewer: resolvedViewer,
                    state,
                    globalFrequencyMinutes: bundle.globalFrequencyMinutes,
                })

                if (cancelled || !popup) return

                await waitForNativeModalSlot()
                if (cancelled) return

                // 曝光先挂起，等 usePopupImpression 确认真的看见了再写频控
                pendingRef.current = { popup, now, resetCycle, cycleMemberIds }
                arm()

                const close = () => {
                    // 用户能点关闭就说明看见了，不必等满 300ms
                    commit()
                    hideModal(RESOURCE_POPUP_MODAL_ID)
                }

                showModal({
                    id: RESOURCE_POPUP_MODAL_ID,
                    priority: RESOURCE_POPUP_MODAL_PRIORITY,
                    closable: true,
                    onClose: close,
                    content: (
                        <ResourcePopupContent
                            popup={popup}
                            onPress={() => {
                                close()
                                void openResourceLink(
                                    popup.appUrl,
                                    resolveLocalizedText(popup.title, i18n.language) || popup.name,
                                )
                            }}
                            onClose={close}
                        />
                    ),
                })
            }

            void run()

            return () => {
                cancelled = true
                // 没看满就离开：丢掉这次曝光，下次进页面重新选，不补记
                pendingRef.current = null
                hideModal(RESOURCE_POPUP_MODAL_ID)
            }
        }, [
            arm,
            commit,
            forceUpgradeVisible,
            hideModal,
            i18n.language,
            viewer.isLoggedIn,
            resolveViewer,
            page,
            scopeKey,
            showModal,
            theme,
        ]),
    )
}

export default useResourcePopup
