import { useSelector } from 'react-redux'
import { jsTheme } from '@/theme/jstheme'
import React, { useState, useRef, useEffect, useCallback } from 'react'
import {
    View,
    TouchableOpacity,
    Pressable,
    Text,
    StyleSheet,
    ScrollView,
    Image,
    Animated,
    Keyboard,
    TouchableWithoutFeedback,
    Dimensions,
    Platform,
} from 'react-native'

const DropdownSelector = ({
    onSelect,
    onOpenChange,
    defaultSelectedKey,
    options = [],
    renderTrigger,
    renderItem,
    isDisable,
    dropdownStyle = { top: 50, left: 0, width: '100%' },
    disabledKeys = [],
}) => {
    const [isVisibleChainSelector, setIsVisibleChainSelector] = useState(false)
    const buttonRef = useRef(null)
    const dropdownRef = useRef(null)
    const theme = useSelector((state) => state.user.theme)

    const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0, width: 100 })
    const fadeAnim = useRef(new Animated.Value(0)).current
    const windowHeight = Dimensions.get('window').height
    const windowWidth = Dimensions.get('window').width
    const [selectedKey, setSelectedKey] = useState(
        defaultSelectedKey || (options[0] && options[0].key),
    )

    useEffect(() => {
        if (defaultSelectedKey) {
            setSelectedKey(defaultSelectedKey)
        }
    }, [defaultSelectedKey])

    const handleSelect = (item) => {
        setSelectedKey(item.key)
        onSelect && onSelect(item)
    }
    // 动画控制
    const toggleAnimation = useCallback(
        (toValue) => {
            Animated.timing(fadeAnim, {
                toValue,
                duration: 200,
                useNativeDriver: true,
            }).start()
        },
        [fadeAnim],
    )

    // 测量按钮位置
    const measureButtonPosition = useCallback(() => {
        if (buttonRef.current) {
            buttonRef.current.measure((x, y, width, height, pageX, pageY) => {
                const adjustedTop = pageY + height + 8
                const adjustedLeft = pageX
                // console.log(
                //     '[ (x, y, width, height, pageX, pageY)  ] >',
                //     x,
                //     y,
                //     width,
                //     height,
                //     pageX,
                //     pageY,
                // )
                // 检查是否超出屏幕底部
                const dropdownHeight = options.length * 40 // 预估每项高度
                const finalTop =
                    adjustedTop + dropdownHeight > windowHeight - 50
                        ? pageY - dropdownHeight - 8 // 改为向上展开
                        : adjustedTop
                // console.log(
                //     '[ adjustedTop+adjustedLeft ] >',
                //     'adjustedTop',
                //     adjustedTop,
                //     'adjustedLeft',
                //     adjustedLeft,
                //     'finalTop',
                //     finalTop,
                //     'dropdownHeight',
                //     dropdownHeight,
                // )

                setDropdownPosition({
                    top: adjustedTop,
                    left: adjustedLeft,
                    width: width,
                })
            })
        }
    }, [windowHeight])

    // 切换下拉菜单
    const toggleDropdown = useCallback(() => {
        if (!isVisibleChainSelector) {
            measureButtonPosition()
            Keyboard.dismiss()
        }
        setIsVisibleChainSelector((prev) => !prev)
    }, [isVisibleChainSelector, measureButtonPosition])

    // 处理外部点击
    const handleOutsidePress = useCallback(() => {
        if (isVisibleChainSelector) {
            toggleDropdown()
        }
    }, [isVisibleChainSelector, toggleDropdown])

    // 动画同步
    useEffect(() => {
        if (isVisibleChainSelector) {
            toggleAnimation(1)
        } else {
            toggleAnimation(0)
        }
        onOpenChange?.(isVisibleChainSelector)
    }, [isVisibleChainSelector, onOpenChange, toggleAnimation])

    // 键盘事件监听
    useEffect(() => {
        const keyboardDidShowListener = Keyboard.addListener(
            Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
            () => {
                if (isVisibleChainSelector) {
                    measureButtonPosition() // 键盘弹出时重新计算位置
                }
            },
        )

        return () => {
            keyboardDidShowListener.remove()
        }
    }, [isVisibleChainSelector, measureButtonPosition])
    const styles = StyleSheet.create({
        container: {
            position: 'relative',
        },

        chainIcon: {
            width: 20,
            height: 20,
            marginRight: 8,
        },
        scrollView: {
            borderRadius: 8,
        },
        dropdown: {
            position: 'absolute',
            padding: 8,
            backgroundColor: jsTheme[theme].bgColor,
            borderRadius: 8,
            shadowColor: jsTheme[theme].colorText,
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.25,
            shadowRadius: 8,
            elevation: 5,
            zIndex: 3,
        },
        option: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: jsTheme[theme].bgColor,
            borderRadius: 6,
        },
        selectedOption: {
            backgroundColor: jsTheme[theme].colorBackgroundPrimary100,
        },
        optionIcon: {
            width: 20,
            height: 20,
            marginRight: 8,
        },
        overlay: {
            width: windowWidth,
            height: windowHeight,
            zIndex: 1,
            backgroundColor: 'transparent',
            position: 'absolute',
            top: -dropdownPosition.top,
            left: -dropdownPosition.left,
        },
        disabledOption: {
            color: 'red',
            opacity: 0.1,
            pointerEvents: 'none',
        },
    })

    return (
        <View>
            <View style={styles.container}>
                {/* 触发按钮 */}
                <Pressable
                    disabled={isDisable}
                    ref={buttonRef}
                    onPress={toggleDropdown}
                    onLayout={measureButtonPosition}
                >
                    {renderTrigger(selectedKey)}
                </Pressable>

                {/* 下拉菜单（带动画） */}
                {isVisibleChainSelector && (
                    <Animated.View
                        ref={dropdownRef}
                        style={[
                            styles.dropdown,
                            {
                                ...(dropdownStyle || {}),
                                opacity: fadeAnim,
                                transform: [
                                    {
                                        translateY: fadeAnim.interpolate({
                                            inputRange: [0, 1],
                                            outputRange: [-10, 0],
                                        }),
                                    },
                                ],
                            },
                        ]}
                    >
                        <ScrollView
                            keyboardShouldPersistTaps="handled"
                            style={styles.scrollView}
                            nestedScrollEnabled
                            showsVerticalScrollIndicator={false}
                        >
                            <View
                                style={{
                                    flexDirection: 'clumn',
                                    // gap: 8,
                                }}
                            >
                                {options.map((item, index) => (
                                    <TouchableOpacity
                                        key={index}
                                        style={[
                                            styles.option,
                                            item.key === selectedKey && styles.selectedOption,
                                            disabledKeys.includes(item.key) &&
                                                styles.disabledOption,
                                        ]}
                                        onPress={() => {
                                            if (!disabledKeys.includes(item.key)) {
                                                handleSelect(item)
                                                toggleDropdown()
                                            }
                                        }}
                                    >
                                        {renderItem(item)}
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </ScrollView>
                    </Animated.View>
                )}
            </View>
            {isVisibleChainSelector && (
                <TouchableWithoutFeedback onPress={handleOutsidePress}>
                    <View style={styles.overlay}></View>
                </TouchableWithoutFeedback>
            )}
        </View>
    )
}

export default DropdownSelector
