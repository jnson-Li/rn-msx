import { useEffect, useRef } from 'react'
import { AppState } from 'react-native'

import { syncServerClock } from './serverClock'

/**
 * 冷启动拉一次服务端时间；每次从后台/非活跃回到前台再拉一次。
 * 失败保持旧 offset（或 0），不阻塞开屏。
 */
export default function ServerClockBootstrap() {
    const appStateRef = useRef(AppState.currentState)

    useEffect(() => {
        syncServerClock()

        const subscription = AppState.addEventListener('change', (nextState) => {
            const prevState = appStateRef.current
            appStateRef.current = nextState

            if (
                (prevState === 'background' || prevState === 'inactive') &&
                nextState === 'active'
            ) {
                syncServerClock()
            }
        })

        return () => subscription.remove()
    }, [])

    return null
}
