import { useEffect, useState } from 'react'
import { Keyboard } from 'react-native'

// 单例监听
let keyboardListeners = []
let currentKeyboardHeight = 0

const keyboardDidShow = (e) => {
    currentKeyboardHeight = e.endCoordinates.height
    keyboardListeners.forEach((listener) => listener(currentKeyboardHeight))
}

const keyboardDidHide = () => {
    currentKeyboardHeight = 0
    keyboardListeners.forEach((listener) => listener(0))
}

Keyboard.addListener('keyboardDidShow', keyboardDidShow)
Keyboard.addListener('keyboardDidHide', keyboardDidHide)

export const useKeyboardHeight = () => {
    const [height, setHeight] = useState(currentKeyboardHeight)

    useEffect(() => {
        const listener = (newHeight) => setHeight(newHeight)
        keyboardListeners.push(listener)
        return () => {
            keyboardListeners = keyboardListeners.filter((l) => l !== listener)
        }
    }, [])

    return height
}
