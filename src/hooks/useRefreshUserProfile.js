import { useCallback } from 'react'
import { useDispatch } from 'react-redux'
import { getUserProfile } from '@/api/auth'
import { setUserInfo } from '@/store/slices/userslices'
import { appStore } from '@/store'
import { isLoggingOut } from '@/utils/logout'

export const useRefreshUserProfile = () => {
    const dispatch = useDispatch()

    return useCallback(async () => {
        const res = await getUserProfile()
        // 登出过程中或已退出后，忽略在途 profile 回包，避免把头像等用户信息写回未登录态
        if (isLoggingOut() || !appStore.getState().user.isLoggedIn) {
            return res
        }
        if (res?.data) {
            dispatch(setUserInfo(res.data))
        }

        return res
    }, [dispatch])
}

export default useRefreshUserProfile
