import React, { useState, useEffect } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, Animated, Dimensions } from 'react-native'
import Icon from '@/components/Icon'
import SuccessIcon from './SuccessIcon'
import { useSelector, useDispatch } from 'react-redux'
import { jsTheme } from '@/theme/jstheme'
const Alert = ({ message, type = 'info', duration = 3000, onClose, showCloseButton = true }) => {
    const [visible, setVisible] = useState(true)
    const fadeAnim = new Animated.Value(0)
    const { width } = Dimensions.get('window')
    const theme = useSelector((state) => state.user.theme)
    console.log(type)
    const alertColors = {
        info: '#3498db',
        success: '#2ecc71',
        warning: '#f39c12',
        error: '#e74c3c',
    }

    useEffect(() => {
        Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
        }).start()

        if (duration) {
            const timer = setTimeout(() => {
                hideAlert()
            }, duration)
            return () => clearTimeout(timer)
        }
    }, [])

    const hideAlert = () => {
        Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
        }).start(() => {
            setVisible(false)
            onClose && onClose()
        })
    }

    if (!visible) return null

    return (
        <Animated.View
            style={[
                styles.container,
                {
                    backgroundColor: theme == 'light' ? '#000' : '#fff',
                    opacity: fadeAnim,
                    top: 100, // 距离顶部100px
                    left: width / 2 - 150, // 水平居中 (假设宽度300)
                    transform: [
                        {
                            translateY: fadeAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [-50, 0], // 从上向下滑入
                            }),
                        },
                    ],
                },
            ]}
        >
            <View className="flex-row items-center flex-1 gap-2">
                <SuccessIcon />
                <Text style={{ color: theme == 'light' ? '#fff' : '#000' }}>{message}</Text>
            </View>
            {showCloseButton && (
                <TouchableOpacity onPress={hideAlert} style={styles.closeButton}>
                    <Icon
                        size={20}
                        style={{ color: theme == 'light' ? '#fff' : '#000' }}
                        icon="&#xe63e;"
                    />
                </TouchableOpacity>
            )}
        </Animated.View>
    )
}

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        width: 300,
        padding: 15,
        borderRadius: 5,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
        elevation: 3,
        zIndex: 1000, // 确保在最上层
    },

    closeButton: {
        alignItems: 'end',
        marginLeft: 10,
        padding: 5,
    },
})

export default Alert
