import { View, StyleSheet, Platform, Text } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'

const SafeArealayout = ({ children, barStyle = 'auto', TopSafeArea = true }) => {
    const insets = useSafeAreaInsets()
    const theme = useSelector((state) => state.user.theme)

    const finalBarStyle = barStyle ?? (theme ? 'light' : 'dark')
    return (
        <View
            style={[
                styles.container,
                {
                    backgroundColor: jsTheme[theme].bgColor,
                    paddingTop: TopSafeArea ? insets.top : 0,
                    // paddingBottom: insets.bottom,
                    // paddingLeft: insets.left,
                    // paddingRight: insets.right,
                },
            ]}
        >
            {Platform.OS !== 'ios' && <StatusBar barStyle={finalBarStyle} />}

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

export default SafeArealayout
