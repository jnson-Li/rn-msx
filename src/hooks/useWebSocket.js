import { useState, useEffect, useCallback, useRef } from 'react'
import { AppState } from 'react-native'
import { getActiveKlineWebSocketURL } from '@/api/api-domain-selector'

export const useWebSocket = (options = {}) => {
    const [isConnected, setIsConnected] = useState(false)
    const [messages, setMessages] = useState([])
    const [error, setError] = useState(null)
    const ws = useRef(null)
    const optionsRef = useRef(options)
    const messagesRef = useRef([])
    const reconnectTimeout = useRef(null)
    const reconnectAttempts = useRef(0)
    const appState = useRef(AppState.currentState)
    // const reconnectTriggerRef = useRef(0)

    const {
        autoReconnect = true,
        reconnectInterval = 10000,
        maxReconnectAttempts = 5,
        trackMessages = false,
        maxMessages = 50,
    } = options

    useEffect(() => {
        optionsRef.current = options
    }, [options])

    // 稳定的connect函数
    const connect = useCallback(async () => {
        // 检查是否已经连接或正在连接
        if (ws.current) {
            const state = ws.current.readyState
            if (state === WebSocket.OPEN || state === WebSocket.CONNECTING) {
                console.log('WebSocket already connected or connecting')
                return
            }
        }

        // 检查重连次数
        if (reconnectAttempts.current >= maxReconnectAttempts) {
            console.log('Max reconnect attempts reached')
            return
        }

        try {
            const socketUrl = await getActiveKlineWebSocketURL(reconnectAttempts.current)
            console.log('Connecting WebSocket, attempt:', reconnectAttempts.current)
            ws.current = new WebSocket(socketUrl)

            ws.current.onopen = () => {
                console.log('WebSocket connected successfully')
                setIsConnected(true)
                setError(null)
                reconnectAttempts.current = 0 // 重置重连计数
                if (optionsRef.current.onOpen) optionsRef.current.onOpen()
            }

            ws.current.onmessage = (event) => {
                const message = JSON.parse(event.data)

                const appendMessage = (prev) => {
                    const next = [...prev, message]
                    return next.length > maxMessages ? next.slice(-maxMessages) : next
                }

                if (trackMessages) {
                    setMessages((prev) => appendMessage(prev))
                } else {
                    messagesRef.current = appendMessage(messagesRef.current)
                }
                if (optionsRef.current.onMessage) optionsRef.current.onMessage(message)
            }

            ws.current.onerror = (error) => {
                console.error('useWebSocket error:', error)
                setError(error)
                if (optionsRef.current.onError) optionsRef.current.onError(error)
            }

            ws.current.onclose = (event) => {
                console.log(
                    'WebSocket closed:',
                    event.code,
                    event.reason,
                    'wasClean:',
                    event.wasClean,
                )
                setIsConnected(false)
                if (optionsRef.current.onClose) optionsRef.current.onClose(event)

                // 只在需要时自动重连
                if (
                    autoReconnect &&
                    event.code !== 1000 &&
                    appState.current === 'active' &&
                    reconnectAttempts.current < maxReconnectAttempts
                ) {
                    const delay = reconnectInterval * Math.pow(1.5, reconnectAttempts.current)
                    reconnectAttempts.current = reconnectAttempts.current + 1

                    console.log(
                        `Reconnecting in ${delay}ms (attempt ${reconnectAttempts.current}/${maxReconnectAttempts})`,
                    )

                    reconnectTimeout.current = setTimeout(() => {
                        connect()
                    }, delay)
                }
            }
        } catch (error) {
            console.error('WebSocket connection error:', error)
            setError(error)

            // 连接失败也尝试重连
            if (autoReconnect && reconnectAttempts.current < maxReconnectAttempts) {
                reconnectAttempts.current = reconnectAttempts.current + 1
                const delay = reconnectInterval * Math.pow(1.5, reconnectAttempts.current - 1)

                reconnectTimeout.current = setTimeout(() => {
                    connect()
                }, delay)
            }
        }
    }, [autoReconnect, reconnectInterval, maxReconnectAttempts, trackMessages, maxMessages])

    // 稳定的disconnect函数
    const disconnect = useCallback((code = 1000, reason = 'Manual disconnect') => {
        if (reconnectTimeout.current) {
            clearTimeout(reconnectTimeout.current)
            reconnectTimeout.current = null
        }

        if (ws.current) {
            console.log('Disconnecting WebSocket')
            ws.current.close(code, reason)
            ws.current = null
        }

        setIsConnected(false)
        reconnectAttempts.current = 0
    }, [])

    // 重置重连计数
    const resetReconnectAttempts = useCallback(() => {
        reconnectAttempts.current = 0
    }, [])

    // 主 useEffect
    useEffect(() => {
        console.log('[ appState.current ] >', appState.current)
        // 只在应用活跃时连接
        if (appState.current === 'active') {
            connect()
        }

        return () => {
            disconnect(1000, 'Component unmount')
        }
    }, [connect, disconnect])

    // AppState 监听
    useEffect(() => {
        const handleAppStateChange = (nextAppState) => {
            console.log('App state changed:', appState.current, '->', nextAppState)

            if (nextAppState === 'background') {
                // 应用进入后台，优雅关闭WebSocket
                disconnect(1000, 'App backgrounded')
            } else if (nextAppState === 'active' && appState.current === 'background') {
                // 从后台回到前台，重新连接
                reconnectAttempts.current = 0 // 重置重连计数
                connect()
            }

            appState.current = nextAppState
        }

        const subscription = AppState.addEventListener('change', handleAppStateChange)

        return () => {
            subscription.remove()
        }
    }, [connect, disconnect])

    return {
        isConnected,
        error,
        send: useCallback((data) => {
            if (ws.current && ws.current.readyState === WebSocket.OPEN) {
                try {
                    if (typeof data === 'object') {
                        ws.current.send(JSON.stringify(data))
                    } else {
                        ws.current.send(data)
                    }
                    return true
                } catch (error) {
                    console.error('Send error:', error)
                    return false
                }
            }
            return false
        }, []),
        connect,
        disconnect,
        resetReconnectAttempts,
        reconnectAttempts: reconnectAttempts.current,
        messages: trackMessages ? messages : messagesRef.current,
    }
}
