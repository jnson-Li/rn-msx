import { useCallback, useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'

import { getUserProfile } from '@/api/auth'
import { updateUserPreference } from '@/api/user-preference'
import { setOneClickCloseConfirm, setUserInfo } from '@/store/slices/userslices.js'

export function useContractOneClickCloseConfirm() {
    const dispatch = useDispatch()
    // 进入交易页后只复用同一个请求，避免重复拉取 profile。
    const fetchPromiseRef = useRef(null)
    // 标记当前页是否已经完成过首次偏好拉取；首次点击一键平仓时会用它兜底等待。
    const loadedRef = useRef(false)
    const oneClickCloseConfirm = useSelector((state) => {
        // 优先使用接口返回的最新偏好配置。
        const preferenceValue = state.user.userInfo?.preference?.one_click_close
        if (preferenceValue === 0 || preferenceValue === 1) {
            return preferenceValue === 1
        }

        // 如果接口数据还没回来，则回退到本地已缓存的 redux 状态。
        const cachedValue = state.user.oneClickCloseConfirm
        return typeof cachedValue === 'boolean' ? cachedValue : true
    })
    // 异步回调里读取最新值，避免闭包拿到旧的确认状态。
    const oneClickCloseConfirmRef = useRef(oneClickCloseConfirm)
    oneClickCloseConfirmRef.current = oneClickCloseConfirm

    const fetchOneClickCloseConfirmPreference = useCallback(async () => {
        if (fetchPromiseRef.current) {
            return fetchPromiseRef.current
        }

        const request = (async () => {
            try {
                const res = await getUserProfile()
                if (res?.extra?.code === 0 && res?.data) {
                    dispatch(setUserInfo(res.data))
                }
            } catch (error) {
                console.error(
                    '[useContractOneClickCloseConfirm] fetch preference failed:',
                    error,
                )
            } finally {
                loadedRef.current = true
            }
        })()

        fetchPromiseRef.current = request
        return request
    }, [dispatch])

    useEffect(() => {
        // 进入页面后预拉一次，后续同页内不重复请求。
        void fetchOneClickCloseConfirmPreference()
    }, [fetchOneClickCloseConfirmPreference])

    const shouldConfirmOneClickClose = useCallback(async () => {
        // 如果用户在首次请求返回前就点击一键平仓，这里先等待接口结果，避免按旧值判断。
        if (!loadedRef.current) {
            await fetchOneClickCloseConfirmPreference()
        }

        return oneClickCloseConfirmRef.current
    }, [fetchOneClickCloseConfirmPreference])

    const disableOneClickCloseConfirm = useCallback(async () => {
        // 先更新当前页本地状态，保证“不再提示”后本页后续点击立即生效。
        dispatch(setOneClickCloseConfirm(false))

        try {
            // 再异步同步到服务端偏好，下次重新进入页面仍然保持关闭确认。
            await updateUserPreference({ one_click_close: 0 })
        } catch (error) {
            console.error(
                '[useContractOneClickCloseConfirm] sync disable preference failed:',
                error,
            )
        }
    }, [dispatch])

    return {
        oneClickCloseConfirm,
        shouldConfirmOneClickClose,
        disableOneClickCloseConfirm,
        refreshOneClickCloseConfirmPreference: fetchOneClickCloseConfirmPreference,
    }
}
