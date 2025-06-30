import React, { useRef, useEffect } from 'react'
import {
    Animated,
    Dimensions,
    StyleSheet,
    TouchableOpacity,
    View,
    PanResponder,
    Text,
} from 'react-native'

const { width: SCREEN_WIDTH } = Dimensions.get('window')

const LeftDrawer = ({ isOpen, onClose, children }) => {
    const translateX = useRef(new Animated.Value(-SCREEN_WIDTH)).current

    // 控制抽屉开关动画
    useEffect(() => {
        Animated.timing(translateX, {
            toValue: isOpen ? 0 : -SCREEN_WIDTH,
            duration: 300,
            useNativeDriver: true,
        }).start()
    }, [isOpen])

    // 只处理左划关闭的手势
    const panResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: (_, gestureState) => {
                // 只响应向左滑动（dx < 0）
                return gestureState.dx < -5
            },
            onPanResponderMove: (_, gestureState) => {
                // 只允许向左拖动（负值）
                if (gestureState.dx < 0) {
                    translateX.setValue(gestureState.dx)
                }
            },
            onPanResponderRelease: (_, gestureState) => {
                // 滑动超过1/3屏幕宽度或速度够快则关闭
                if (gestureState.dx < -SCREEN_WIDTH / 3 || gestureState.vx < -0.3) {
                    onClose()
                } else {
                    // 否则恢复打开状态
                    Animated.spring(translateX, {
                        toValue: 0,
                        useNativeDriver: true,
                    }).start()
                }
            },
        }),
    ).current

    return (
        <Animated.View
            style={[
                styles.container,
                {
                    transform: [{ translateX }],
                },
            ]}
            {...panResponder.panHandlers}
        >
            <View style={styles.drawerContent}>
                {/* 右上角关闭按钮 */}
                <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                    <Text style={styles.closeText}>✕</Text>
                </TouchableOpacity>

                {/* 自定义内容 */}
                {children}
            </View>
        </Animated.View>
    )
}

const styles = StyleSheet.create({
    container: {
        ...StyleSheet.absoluteFillObject,
        zIndex: 100,
        flex: 1,
        backgroundColor: 'white',
        shadowColor: '#000',
        shadowOffset: { width: 2, height: 0 },
        shadowOpacity: 0.25,
        shadowRadius: 10,
        elevation: 10,
    },
    drawerContent: {
        flex: 1,
        paddingTop: 50,
    },
    closeButton: {
        position: 'absolute',
        top: 40,
        right: 20,
        zIndex: 101,
        backgroundColor: '#eee',
        borderRadius: 15,
        width: 30,
        height: 30,
        justifyContent: 'center',
        alignItems: 'center',
    },
    closeText: {
        fontSize: 18,
        fontWeight: 'bold',
    },
})

export default LeftDrawer
