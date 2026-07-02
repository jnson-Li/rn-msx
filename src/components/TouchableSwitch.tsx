import React, { useState } from 'react'
import { View, TouchableOpacity, StyleSheet } from 'react-native'

const TouchableSwitch = (props: any) => {
    const {
        isChecked,
        onToggle,
        id,
        containerWidth,
        containerHeight,
        toggleWidth,
        toggleHeight,
        travelDistance,
        toggleColor,
        containerColor,
        activeColor,
    } = props

    const styles = StyleSheet.create({
        container: {
            width: containerWidth || 35,
            height: containerHeight || 18,
            borderRadius: 40,
            backgroundColor: containerColor || '#ccc',
            justifyContent: 'center',
            paddingHorizontal: 0,
        },
        active: {
            backgroundColor: activeColor || '#3366FF',
        },
        toggle: {
            width: toggleWidth || 30,
            height: toggleHeight || 20,
            borderRadius: 40,
            backgroundColor: toggleColor || '#f5f5f5',
            elevation: 2,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 2,
            transform: [{ translateX: 3 }],
        },
        toggleOn: {
            transform: [{ translateX: travelDistance || 18 }],
        },
    })
    return (
        <TouchableOpacity onPress={() => onToggle(isChecked, id)} activeOpacity={0.7}>
            <View style={[styles.container, isChecked ? styles.active : null]}>
                <View style={[styles.toggle, isChecked ? styles.toggleOn : null]}></View>
            </View>
        </TouchableOpacity>
    )
}

export default TouchableSwitch
