import React, { createContext, useContext, useState, useCallback, useEffect } from 'react'
import Toast from '@/components/Toast'
import { setGlobalToast, setTFunction } from '@/utils/handle-response-error'
import { useTranslation } from 'react-i18next'
import { setToastModalBlocking } from '@/utils/nativeModalCoordinator'

const ToastContext = createContext(null)

const defaultOptions = {
    message: '',
    type: '',
    position: 'center',
    offset: -20,
    duration: 2000,
    useModal: true,
}

export const ToastProvider = ({ children }) => {
    const [toastKey, setToastKey] = useState(0)
    const [toastState, setToastState] = useState({
        visible: false,
        ...defaultOptions,
    })

    const { t } = useTranslation()

    const show = useCallback((options) => {
        const useModal = options?.useModal ?? defaultOptions.useModal
        if (useModal) {
            setToastModalBlocking(true)
        }
        setToastKey((k) => k + 1)
        setToastState({
            visible: true,
            ...defaultOptions,
            ...options,
        })
    }, [])

    const hide = useCallback(() => {
        setToastState((prev) => {
            if (prev.useModal !== false) {
                setToastModalBlocking(false)
            }
            return { ...prev, visible: false }
        })
    }, [])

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
            {/* 每次 show 换新 key，连续弹出时重播动画，替代原队列 */}
            <Toast key={toastKey} {...toastState} onHide={hide} />
        </ToastContext.Provider>
    )
}

export const useToast = () => useContext(ToastContext)
