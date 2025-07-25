// AlertContext.js
import React, { createContext, useState } from 'react'
import Alert from '../components/Alert'

export const AlertContext = createContext()

export const AlertProvider = ({ children }) => {
    const [alert, setAlert] = useState(null)

    const showAlert = (message, options = {}) => {
        setAlert({ message, ...options })
    }

    const hideAlert = () => {
        setAlert(null)
    }
    console.log('alert信息', alert)

    return (
        <AlertContext.Provider value={{ showAlert, hideAlert }}>
            {children}
            {alert && (
                <Alert
                    message={alert.message}
                    type={alert.type}
                    duration={alert.duration}
                    onClose={hideAlert}
                />
            )}
        </AlertContext.Provider>
    )
}

// 使用示例
// 在任何组件中:
// const { showAlert } = useContext(AlertContext);
// showAlert('这是一条消息', { type: 'success' });
