import React, { memo, useMemo } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'

type TouchableSwitchProps = {
    isChecked?: boolean
    onToggle?: (isChecked: boolean, id?: unknown) => void
    id?: unknown
    containerWidth?: number
    containerHeight?: number
    toggleWidth?: number
    toggleHeight?: number
    /** @deprecated 兼容旧调用，等同 toggleWidth/toggleHeight */
    toggleSize?: number
    travelDistance?: number
    toggleColor?: string
    containerColor?: string
    activeColor?: string
    disabled?: boolean
}

const TouchableSwitch = ({
    isChecked = false,
    onToggle,
    id,
    containerWidth = 35,
    containerHeight = 18,
    toggleWidth,
    toggleHeight,
    toggleSize,
    travelDistance = 18,
    toggleColor = '#f5f5f5',
    containerColor = '#ccc',
    activeColor = '#3366FF',
    disabled = false,
}: TouchableSwitchProps) => {
    const knobWidth = toggleWidth ?? toggleSize ?? 20
    const knobHeight = toggleHeight ?? toggleSize ?? 20

    const styles = useMemo(
        () =>
            StyleSheet.create({
                container: {
                    width: containerWidth,
                    height: containerHeight,
                    borderRadius: Math.max(containerWidth, containerHeight),
                    backgroundColor: containerColor,
                    justifyContent: 'center',
                    paddingHorizontal: 0,
                },
                active: {
                    backgroundColor: activeColor,
                },
                toggle: {
                    width: knobWidth,
                    height: knobHeight,
                    borderRadius: Math.max(knobWidth, knobHeight) / 2,
                    backgroundColor: toggleColor,
                    elevation: 2,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.1,
                    shadowRadius: 2,
                    transform: [{ translateX: 2 }],
                },
                toggleOn: {
                    transform: [{ translateX: travelDistance }],
                },
            }),
        [
            activeColor,
            containerColor,
            containerHeight,
            containerWidth,
            knobHeight,
            knobWidth,
            toggleColor,
            travelDistance,
        ],
    )

    return (
        <Pressable
            hitSlop={4}
            disabled={disabled}
            onPress={(event) => {
                event.stopPropagation?.()
                if (disabled) return
                // 与历史调用约定一致：回传当前勾选态，由调用方自行取反
                onToggle?.(isChecked, id)
            }}
        >
            <View style={[styles.container, isChecked ? styles.active : null]}>
                <View
                    pointerEvents="none"
                    style={[styles.toggle, isChecked ? styles.toggleOn : null]}
                />
            </View>
        </Pressable>
    )
}

export default memo(TouchableSwitch)
