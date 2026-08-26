import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'

/** 连续可见多久才算一次曝光 */
const VISIBLE_THRESHOLD_MS = 300

interface UsePopupImpressionOptions {
    /** 本弹窗在 ModalStack 里的 id */
    modalId: string
    /** ModalStack 当前栈顶的 id */
    topModalId: string | null
    /** 达成曝光时调用，保证只会被调用一次 */
    onImpression: () => void
}

/**
 * 「用户真正看见了」才记曝光。
 *
 * 之前是 showModal() 之后立刻记，等于把「该弹」当成「弹到了」。这在两种情况下会算错：
 * - 栈里有更高优先级的弹窗（强制更新 100 / 软更新 20 / IP 限制 10）时，
 *   运营弹窗虽然在栈里，但被上层遮罩盖住且不可点，用户根本没看到
 * - 刚推进栈用户就切走或退到后台
 * 两种情况都会白白消耗一次曝光，而且因为全局控频与轮转都以曝光为准，
 * 后面的弹窗会跟着一起被挡掉。
 *
 * 这里把曝光定义为：成为栈顶 + App 在前台 + 连续保持 300ms。
 * 用户主动关闭或点击跳转也直接算数 —— 能操作就说明看见了，不必等满 300ms。
 * 计时器在离开栈顶、退到后台、组件卸载时一律取消，不补记。
 */
export const usePopupImpression = ({
    modalId,
    topModalId,
    onImpression,
}: UsePopupImpressionOptions) => {
    const committedRef = useRef(false)
    const onImpressionRef = useRef(onImpression)
    onImpressionRef.current = onImpression

    const [appActive, setAppActive] = useState(() => AppState.currentState === 'active')

    useEffect(() => {
        const subscription = AppState.addEventListener('change', (next) => {
            setAppActive(next === 'active')
        })

        return () => subscription.remove()
    }, [])

    /** 用户操作触发的即时确认（关闭 / 点击跳转） */
    const commit = useCallback(() => {
        if (committedRef.current) return
        committedRef.current = true
        onImpressionRef.current()
    }, [])

    /**
     * 换一个待确认的弹窗时必须调用。
     * 一次会话里会连着弹好几个（切 Tab、轮转），不重置的话
     * 第一个确认之后 committedRef 一直是 true，后面的永远记不上曝光。
     */
    const [armToken, setArmToken] = useState(0)
    const arm = useCallback(() => {
        committedRef.current = false
        setArmToken((value) => value + 1)
    }, [])

    useEffect(() => {
        if (committedRef.current) return
        if (topModalId !== modalId) return
        if (!appActive) return

        const timer = setTimeout(commit, VISIBLE_THRESHOLD_MS)
        return () => clearTimeout(timer)
        // armToken 进依赖：重新挂起一个弹窗时要重跑一次计时，
        // 否则 topModalId 没变（还是本弹窗）就不会重新起计时器
    }, [appActive, armToken, commit, modalId, topModalId])

    return { commit, arm }
}

export default usePopupImpression
