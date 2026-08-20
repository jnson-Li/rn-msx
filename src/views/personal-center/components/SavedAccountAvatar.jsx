import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { useSelector } from 'react-redux'

import AvatarLight from '@/assets/icon/avatar/AvatarLight'
import AvatarDark from '@/assets/icon/avatar/AvatarDark'

export default function SavedAccountAvatar({ avatar, size = 52 }) {
    const theme = useSelector((state) => state.user.theme)

    if (avatar) {
        return (
            <Image
                source={{ uri: avatar }}
                contentFit="cover"
                style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}
            />
        )
    }

    return (
        <View style={{ width: size, height: size }}>
            {theme === 'light' ? <AvatarLight size={size} /> : <AvatarDark size={size} />}
        </View>
    )
}

const styles = StyleSheet.create({
    avatar: {
        overflow: 'hidden',
    },
})
