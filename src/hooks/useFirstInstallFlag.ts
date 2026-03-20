import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import type { AppDispatch, RootState } from '@/store'
import { setHasOpenedBefore } from '@/store/slices/app-slice'

export default function useFirstInstallFlag() {
    const dispatch = useDispatch<AppDispatch>()
    const hasOpenedBefore = useSelector((state: RootState) => state.appFlags.hasOpenedBefore)

    useEffect(() => {
        if (!hasOpenedBefore) {
            dispatch(setHasOpenedBefore(true))
        }
    }, [dispatch, hasOpenedBefore])
}
