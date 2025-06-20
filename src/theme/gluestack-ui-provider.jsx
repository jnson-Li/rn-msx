import React, { useEffect } from 'react'
import { themes } from '@/theme/theme.js'
import { View, ViewProps } from 'react-native'
import { OverlayProvider } from '@gluestack-ui/overlay'
import { ToastProvider } from '@gluestack-ui/toast'
import { useColorScheme } from 'nativewind'
import { useSelector, useDispatch } from 'react-redux'
import { setTheme } from '@/store/slices/userslices'

// export type ModeType = 'light' | 'dark' | 'system';

export function GluestackUIProvider({ mode = 'light', ...props }) {
    const { colorScheme, setColorScheme } = useColorScheme()
    const theme = useSelector((state) => state.user.theme)
    const dispatch = useDispatch()

    console.log('themeglu', theme)

    // useEffect(() => {
    //     // setColorScheme(theme)
    //     dispatch(setTheme(theme))
    //     // eslint-disable-next-line react-hooks/exhaustive-deps
    // }, [theme])

    return (
        <View style={[themes[theme], { flex: 1, height: '100%', width: '100%' }, props.style]}>
            <OverlayProvider>
                <ToastProvider>{props.children}</ToastProvider>
            </OverlayProvider>
        </View>
    )
}
