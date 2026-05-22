import React, { useEffect, useRef } from 'react'
import { RefreshControl, StyleSheet, View } from 'react-native'
import { useSelector } from 'react-redux'
import LottieView from 'lottie-react-native'

import loadingDark from '@/assets/lottie/loading/loading_dark.json'
import loadingLight from '@/assets/lottie/loading/loading_light.json'

export function ThemedRefreshControl(props) {
    return (
        <RefreshControl
            tintColor="transparent"
            colors={['transparent']}
            progressBackgroundColor="transparent"
            {...props}
        />
    )
}

export function ThemedRefreshOverlay({ refreshing, top = 6, size = 44 }) {
    const theme = useSelector((state) => state.user.theme)
    const animationRef = useRef(null)
    const source = theme === 'dark' ? loadingDark : loadingLight

    useEffect(() => {
        if (!refreshing) return
        animationRef.current?.play()
    }, [refreshing, source])

    if (!refreshing) return null

    return (
        <View pointerEvents="none" style={styles.overlay}>
            <View style={{ marginTop: top }}>
                <LottieView
                    ref={animationRef}
                    source={source}
                    style={{ width: size, height: size }}
                    resizeMode="contain"
                    autoPlay={false}
                    loop={true}
                />
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFillObject,
        alignItems: 'center',
    },
})
