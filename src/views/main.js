// Main.js
import { Text, View, Button } from 'react-native'
import { useTheme } from '../hooks/ThemeContext.js'

export default function Main() {
    const { theme, setTheme } = useTheme()

    return (
        <View
            className={`${theme === 'dark' ? 'dark' : ''} flex-1 justify-center items-center bg-white dark:bg-black`}
        >
            <Text className="text-black dark:text-[#f90]">
                当前主题：{theme}
            </Text>
            <View className="w-[100px] h-[100px] bg-[#f90] dark:bg-red-500 rounded-lg justify-center items-center"></View>
            <Button
                title="切换主题"
                onPress={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            />
        </View>
    )
}
