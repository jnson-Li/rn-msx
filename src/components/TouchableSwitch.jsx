import React, { useState } from 'react'
import { View, TouchableOpacity, StyleSheet } from 'react-native'
const TouchableSwitch = (props) => {
    const { isChecked, onToggle, containerWidth, containerHeight, toggleSize, travelDistance } =
        props

    const styles = StyleSheet.create({
        container: {
            width: containerWidth || 35,
            height: containerHeight || 18,
            borderRadius: 12,
            // backgroundColor: '#ccc',
            justifyContent: 'center',
            paddingHorizontal: 0,
        },
        active: {
            backgroundColor: '#fff',
        },
        toggle: {
            width: toggleSize || 20,
            height: toggleSize || 20,
            borderRadius: 12,
            // backgroundColor: '#f5f5f5',
            elevation: 2,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 2,
            transform: [{ translateX: 1 }],
        },
        toggleOn: {
            transform: [{ translateX: travelDistance || 18 }],
        },
    })
    return (
        <TouchableOpacity onPress={() => onToggle(isChecked)} activeOpacity={0.7}>
            <View
                style={[styles.container, isChecked ? styles.active : null]}
                className="bg-[#EAEAEA]"
            >
                <View
                    style={[styles.toggle, isChecked ? styles.toggleOn : null]}
                    className="bg-[--bg-color]"
                ></View>
            </View>
        </TouchableOpacity>
    )
}

export default TouchableSwitch
