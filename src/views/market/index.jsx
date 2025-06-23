import React from 'react'

// Main.js
import { Text, View, Button, Pressable } from 'react-native'
import { useTranslation } from 'react-i18next'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useSelector, useDispatch } from 'react-redux'
import { setTheme } from '@/store/slices/userslices'
import { Button as GButton, ButtonText } from '@/components/ui/button'

function Example() {
    return (
        <GButton className="bg-red-600" size="md" variant="solid" action="primary">
            <ButtonText>Hello World!</ButtonText>
        </GButton>
    )
}
export default function Main({ navigation }) {
    const dispatch = useDispatch()
    const theme = useSelector((state) => state.user.theme)
    const { t, i18n } = useTranslation()
    return (
        <SafeAreaView>
            <View className="w-full">
                <View className="items-center justify-center bg-[--bg-color]">
                    <Text className="text-[--color-text]">
                        {t('swaptrade_placeorder_dialog_title_theme')}：{theme}{' '}
                        {t('a11y_web_anim_btn_universal_pause')}
                    </Text>
                    <Button
                        onPress={() => dispatch(setTheme(theme == 'dark' ? 'light' : 'dark'))}
                        title="切换主题"
                    />

                    <View className="flex flex-row gap-5 mt-[20px]">
                        <Pressable onPress={() => i18n.changeLanguage('zh')}>
                            <View>
                                <Text>zh2</Text>
                                <Text
                                    style={{
                                        fontFamily: 'iconfont',
                                    }}
                                    className="iconfont text-[#f90] text-[40px]"
                                >
                                    &#xe661;
                                </Text>
                            </View>
                        </Pressable>
                        <Pressable onPress={() => i18n.changeLanguage('en')}>
                            <View>
                                <Text>zh</Text>
                            </View>
                        </Pressable>
                        <Pressable onPress={() => i18n.changeLanguage('ko')}>
                            <View>
                                <Text>zh</Text>
                            </View>
                        </Pressable>
                        <View>
                            <Button
                                onPress={() => navigation.navigate('Other')}
                                title="跳转"
                            ></Button>
                        </View>
                    </View>
                    <Example />
                </View>
            </View>
        </SafeAreaView>
    )
}
