import React, { createContext, useContext, useState, useCallback } from 'react'
import Toast from '@/components/Toast' // 你前面写好的 Toast 组件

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

    const show = useCallback((options) => {
        setToastState({ ...toastState, visible: true, ...options })
    }, [])

    const hide = () => {
        setToastState((prev) => ({ ...prev, visible: false }))
    }

    return (
        <ToastContext.Provider value={{ show, hide }}>
            {children}
            <Toast {...toastState} onHide={hide} />
        </ToastContext.Provider>
    )
}

export const useToast = () => useContext(ToastContext)
