import { useCallback } from 'react'
import { useDispatch } from 'react-redux'
import { getUserProfile } from '@/api/auth'
import { setUserInfo } from '@/store/slices/userslices'

export const useRefreshUserProfile = () => {
    const dispatch = useDispatch()

    return useCallback(async () => {
        const res = await getUserProfile()
        console.log('[ useRefreshUserProfile ] >', res.data)
        if (res?.data) {
            dispatch(setUserInfo(res.data))
        }

        return res
    }, [dispatch])
}

export default useRefreshUserProfile
