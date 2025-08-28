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
        position: 'center',
        offset: 0,
        duration: 3000,
    })
    const { t } = useTranslation()
    const show = useCallback((options) => {
        // console.log('options', options)
        setToastState({ ...toastState, visible: true, ...options })
    }, [])

    const hide = () => {
        setToastState((prev) => ({ ...prev, visible: false }))
    }

    const toast = useRef({
        show,
        hide,
    }).current

    useEffect(() => {
        setGlobalToast(toast)
    }, [])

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
