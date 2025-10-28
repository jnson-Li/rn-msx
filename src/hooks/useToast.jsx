import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react'
import Toast from '@/components/Toast' // 你前面写好的 Toast 组件
import { setGlobalToast, setTFunction } from '@/utils/handle-response-error'
import { useTranslation } from 'react-i18next'
const ToastContext = createContext(null)

export const ToastProvider = ({ children }) => {
    const [toastState, setToastState] = useState({
        visible: false,
        message: '',
        type: '',
        position: 'top',
        offset: -20,
        duration: 2000,
    })
    console.log('[ toastState ] >', toastState)
    // ✅ 添加队列管理
    const queueRef = useRef([])
    const isShowingRef = useRef(false)

    const { t } = useTranslation()

    // ✅ 显示下一个 Toast
    const showNext = useCallback(() => {
        if (queueRef.current.length === 0) {
            isShowingRef.current = false
            return
        }

        isShowingRef.current = true
        const nextToast = queueRef.current.shift()

        setToastState({
            visible: true,
            ...nextToast,
        })
    }, [])

    // ✅ 改进的 show 方法 - 支持队列
    const show = useCallback(
        (options) => {
            console.log('收到的 options:', options) // 调试
            console.log('offset 参数:', options?.offset) // 调试
            const toastConfig = {
                message: '',
                type: 'info',
                position: 'top',
                offset: -20,
                duration: 2000,
                ...options,
            }

            // 加入队列
            queueRef.current.push(toastConfig)

            // 如果当前没有显示 Toast,立即显示
            if (!isShowingRef.current) {
                showNext()
            }
        },
        [showNext],
    )

    // ✅ 改进的 hide 方法 - 显示队列中的下一个
    const hide = useCallback(() => {
        setToastState((prev) => ({ ...prev, visible: false }))

        // 延迟一小段时间后显示下一个,避免动画重叠
        setTimeout(() => {
            showNext()
        }, 300) // 等待淡出动画完成
    }, [showNext])

    // const toast = useRef({
    //     show,
    //     hide,
    // }).current

    useEffect(() => {
        setGlobalToast({ show, hide })
    }, [show, hide])

    useEffect(() => {
        if (t) {
            setTFunction(t)
        }
    }, [t])
    return (
        <ToastContext.Provider value={{ show, hide }}>
            {children}
            <Toast {...toastState} onHide={hide} />
        </ToastContext.Provider>
    )
}

export const useToast = () => useContext(ToastContext)
