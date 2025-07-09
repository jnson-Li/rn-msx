import { useEffect, useRef } from 'react'

function debounce(func, wait) {
    let timeout
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout)
            func(...args)
        }
        clearTimeout(timeout)
        timeout = setTimeout(later, wait)
    }
}

/**
 * 防抖 Hook
 * @param {Function} callback - 需要防抖的函数
 * @param {number} delay - 防抖延迟时间(毫秒)
 * @returns {Function} - 防抖后的函数
 */
export default function useDebounce(callback, delay) {
    const debouncedFnRef = useRef(debounce(callback, delay))

    useEffect(() => {
        return () => {
            // 使用我们自己的防抖实现不需要 cancel 方法
            // 只需要清除定时器
            if (debouncedFnRef.current.timeout) {
                clearTimeout(debouncedFnRef.current.timeout)
            }
        }
    }, [])

    // 当依赖项变化时更新防抖函数
    useEffect(() => {
        debouncedFnRef.current = debounce(callback, delay)
    }, [callback, delay])

    return debouncedFnRef.current
}
