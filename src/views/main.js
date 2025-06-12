// Main.js
import { Text, View, Button, TextInput, Pressable } from 'react-native'
import { useTheme } from '@/hooks/useThemeContext.js'
import { useTranslation } from 'react-i18next'
export default function Main() {
    const { theme, setTheme } = useTheme()
    const { t, i18n } = useTranslation()
    return (
        <View className={`${theme === 'dark' ? 'dark' : ''} w-full`}>
            <View className="items-center justify-center flex-1 bg-white dark:bg-black">
                <Text className="text-black dark:text-[#fff]">
                    {t('swaptrade_placeorder_dialog_title_theme')}：{theme}{' '}
                    {t('a11y_web_anim_btn_universal_pause')}
                </Text>
                <View className="w-[100px] h-[100px] bg-[#f90] dark:bg-red-500 rounded-lg justify-center items-center"></View>
                <Button
                    onPress={() => setTheme(theme == 'dark' ? 'light' : 'dark')}
                    title="切换主题"
                />
                <View className="flex flex-row gap-5 mt-[20px]">
                    <Pressable onPress={() => i18n.changeLanguage('zh')}>
                        <View style={{ padding: 20, backgroundColor: 'lightblue' }}>
                            <Text>zh</Text>
                        </View>
                    </Pressable>
                    <Pressable onPress={() => i18n.changeLanguage('en')}>
                        <View style={{ padding: 20, backgroundColor: 'lightblue' }}>
                            <Text>zh</Text>
                        </View>
                    </Pressable>
                    <Pressable onPress={() => i18n.changeLanguage('ko')}>
                        <View style={{ padding: 20, backgroundColor: 'lightblue' }}>
                            <Text>zh</Text>
                        </View>
                    </Pressable>
                </View>
            </View>
        </View>
    )
}
