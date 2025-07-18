import React, { useState, useMemo, useRef } from 'react'
import { View, Text, StyleSheet, Dimensions } from 'react-native'
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated'
import { translate } from '../utils/handle-response-error'

const Tooltip = ({
    children,
    content,
    visible = false,
    placement = 'top',
    offset = 8,
    backgroundColor = '#333',
    textColor = '#fff',
    maxWidth = Dimensions.get('window').width * 0.7,
    showArrow = true,
    onDismiss,
}) => {
    const childRef = useRef(null)
    const [measurements, setMeasurements] = useState({ x: 0, y: 0, width: 0, height: 0 })

    // 计算Tooltip位置
    const tooltipStyle = useMemo(() => {
        const base = { position: 'absolute' }

        switch (placement) {
            case 'top':
                return {
                    ...base,
                    bottom: '100%',
                    left: '50%',
                    marginBottom: offset,
                    transform: [{ translateX: '-50%' }],
                }
            case 'bottom':
                return {
                    ...base,
                    top: '100%',
                    left: '50%',
                    marginTop: offset,
                    transform: [{ translateX: '-50%' }],
                }
            case 'left':
                return {
                    ...base,
                    right: '100%',
                    top: '50%',
                    marginRight: offset,
                    transform: [{ translateY: '-50%' }],
                }
            case 'right':
                return {
                    ...base,
                    left: '100%',
                    top: '50%',
                    marginLeft: offset,
                    transform: [{ translateY: '-50%' }],
                }
            default:
                return base
        }
    }, [placement, offset])

    // 箭头样式 - 改进版
    const arrowStyle = useMemo(() => {
        const base = {
            position: 'absolute',
            width: 10,
            height: 10,
            backgroundColor: 'transparent',
        }

        switch (placement) {
            case 'top':
                return {
                    ...base,
                    bottom: -10,
                    left: '50%',
                    borderLeftWidth: 5,
                    borderRightWidth: 5,
                    borderTopWidth: 5,
                    borderLeftColor: 'transparent',
                    borderRightColor: 'transparent',
                    borderBottomColor: backgroundColor,
                    transform: [{ translateX: -5 }],
                }
            case 'bottom':
                return {
                    ...base,
                    top: -10,
                    left: '50%',
                    borderLeftWidth: 5,
                    borderRightWidth: 5,
                    borderBottomWidth: 5,
                    borderLeftColor: 'transparent',
                    borderRightColor: 'transparent',
                    borderTopColor: backgroundColor,
                    transform: [{ translateX: -5 }],
                }
            case 'left':
                return {
                    ...base,
                    right: -10,
                    top: '50%',
                    borderTopWidth: 5,
                    borderBottomWidth: 5,
                    borderLeftWidth: 5,
                    borderTopColor: 'transparent',
                    borderBottomColor: 'transparent',
                    borderRightColor: backgroundColor,
                    transform: [{ translateY: -5 }],
                }
            case 'right':
                return {
                    ...base,
                    left: -10,
                    top: '50%',
                    borderTopWidth: 5,
                    borderBottomWidth: 5,
                    borderRightWidth: 5,
                    borderTopColor: 'transparent',
                    borderBottomColor: 'transparent',
                    borderLeftColor: backgroundColor,
                    transform: [{ translateY: -5 }],
                }
            default:
                return base
        }
    }, [placement, backgroundColor])

    const onChildLayout = (e) => {
        setMeasurements({
            x: e.nativeEvent.layout.x,
            y: e.nativeEvent.layout.y,
            width: e.nativeEvent.layout.width,
            height: e.nativeEvent.layout.height,
        })
    }

    return (
        <View style={styles.container}>
            {React.cloneElement(children, {
                ref: childRef,
                onLayout: onChildLayout,
            })}

            {visible && (
                <Animated.View
                    entering={FadeIn.duration(200)}
                    exiting={FadeOut.duration(200)}
                    style={[styles.tooltip, tooltipStyle, { backgroundColor, maxWidth }]}
                >
                    <Text style={[styles.content, { color: textColor }]} numberOfLines={0}>
                        {content}
                    </Text>
                    {showArrow && <View style={[styles.arrow, arrowStyle]} />}
                </Animated.View>
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        position: 'relative',
    },
    tooltip: {
        padding: 8,
        borderRadius: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
        zIndex: 1000,
        alignItems: 'center',
        justifyContent: 'center',
    },
    content: {
        fontSize: 14,
        lineHeight: 20,
    },
    arrow: {
        position: 'absolute',
        width: 0,
        height: 0,
        backgroundColor: 'transparent',
        borderStyle: 'solid',
    },
})

export default Tooltip
