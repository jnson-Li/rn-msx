import { useRef, useCallback, useEffect } from 'react'

function useThrottle(callback, delay = 1000) {
    const lastExecuted = useRef(Date.now())
    const timeoutRef = useRef(null)

    const throttledFn = useCallback(
        (...args) => {
            const now = Date.now()
            const timeSinceLastExec = now - lastExecuted.current

            if (timeSinceLastExec >= delay) {
                // 如果超过延迟时间，立即执行
                callback(...args)
                lastExecuted.current = now
            } else {
                // 否则设置定时器
                if (timeoutRef.current) {
                    clearTimeout(timeoutRef.current)
                }
                timeoutRef.current = setTimeout(() => {
                    callback(...args)
                    lastExecuted.current = Date.now()
                }, delay - timeSinceLastExec)
            }
        },
        [callback, delay],
    )

    // 清理定时器
    useEffect(() => {
        return () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current)
            }
        }
    }, [])

    return throttledFn
}

export default useThrottle
