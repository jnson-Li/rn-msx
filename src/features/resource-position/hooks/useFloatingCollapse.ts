import { useCallback, useEffect, useRef, useState } from 'react'
import { useFocusEffect } from '@react-navigation/native'

import { subscribeResourceScroll } from '../services/floatingScrollSignal'

/** 滚动结束后多久自动回弹 */
const RESTORE_DELAY_MS = 800

/**
 * 浮窗的情境感知收起状态。
 *
 * 1. 页面滚动即收起，滚动结束 800ms 后自动展开
 * 2. 收起状态下切走再回到本页，自动展开
 * 3. 收起状态下点击浮窗只展开，不跳转（跳转拦截在组件里）
 *
 * 回弹计时器只在「这一轮滚动真的结束了」之后才起步，不是对 onScroll 做防抖：
 * 手指按住不动时 onScroll 会停，纯防抖会在手指还没抬起时就把浮窗弹回来，
 * 慢速拖动看起来就是一直闪。拖动/惯性期间只负责把计时器取消掉。
 *
 * 注意规则 2 的触发面很窄：既然滚动停下 800ms 就会自己弹回来，
 * 只有「边滚边切 Tab」这 800ms 内离开才会带着收起状态回来。
 * 按需求原文实现，行为无害。
 */
export const useFloatingCollapse = () => {
    const [collapsed, setCollapsed] = useState(false)
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    /** 手指正在拖动，或惯性滑动尚未结束 */
    const scrollingRef = useRef(false)

    const clearTimer = () => {
        if (!timerRef.current) return
        clearTimeout(timerRef.current)
        timerRef.current = null
    }

    const armRestore = () => {
        clearTimer()
        timerRef.current = setTimeout(() => {
            timerRef.current = null
            setCollapsed(false)
        }, RESTORE_DELAY_MS)
    }

    const expand = useCallback(() => {
        clearTimer()
        scrollingRef.current = false
        setCollapsed(false)
    }, [])

    useEffect(() => {
        const unsubscribe = subscribeResourceScroll((phase) => {
            if (phase === 'end') {
                scrollingRef.current = false
                armRestore()
                return
            }

            // begin / move：一律收起。setCollapsed(true) 在已经是 true 时 React 会跳过重渲染
            setCollapsed(true)

            if (phase === 'begin') {
                scrollingRef.current = true
                clearTimer()
                return
            }

            // move：拖动或惯性期间不许回弹；
            // 没有配对的 begin（例如代码触发的滚动）时退化成防抖，避免永远卡在收起态
            if (scrollingRef.current) clearTimer()
            else armRestore()
        })

        return () => {
            unsubscribe()
            clearTimer()
        }
    }, [])

    // 规则 2：回到本页时一定是展开态
    useFocusEffect(
        useCallback(() => {
            expand()
        }, [expand]),
    )

    return { collapsed, expand }
}

export default useFloatingCollapse
