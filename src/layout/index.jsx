import { View, StyleSheet, Platform, Text } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '@/hooks/useTheme'
const Layout = ({ children, backgroundColor, barStyle = 'auto' }) => {
    const insets = useSafeAreaInsets()
    const { theme } = useTheme()
    const statusBarHeight = Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 0
    const isDark = theme === 'dark'
    // 动态状态栏风格 & 背景
    const finalBackgroundColor = backgroundColor ?? (isDark ? '#000000' : '#ffffff')
    const finalBarStyle = barStyle ?? (isDark ? 'light' : 'dark')
    return (
        <View
            style={[
                styles.container,
                {
                    backgroundColor: '#000000',
                    // paddingTop: Platform.select({
                    //     ios: insets.top,
                    //     android: statusBarHeight,
                    // }),
                    // paddingBottom: insets.bottom,
                    // paddingLeft: insets.left,
                    // paddingRight: insets.right,
                },
            ]}
        >
            <StatusBar barStyle={finalBarStyle} />
            {/* <Text className="text-[#fff]">Layout</Text> */}
            {children}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
})

export default Layout
