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
export default function useDebounce(callback, delay = 1000) {
    const debouncedFnRef = useRef(debounce(callback, delay))

    useEffect(() => {
        return () => {
            if (debouncedFnRef.current.timeout) {
                clearTimeout(debouncedFnRef.current.timeout)
            }
        }
    }, [])

    useEffect(() => {
        debouncedFnRef.current = debounce(callback, delay)
    }, [callback, delay])

    return debouncedFnRef.current
}
