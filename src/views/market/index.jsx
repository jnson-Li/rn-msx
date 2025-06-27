import React, { useState } from 'react'

import { Text, View, Button, Pressable, TouchableWithoutFeedback } from 'react-native'
import { useTranslation } from 'react-i18next'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useSelector, useDispatch } from 'react-redux'
import { setTheme, setLanguage } from '@/store/slices/userslices'
import { Input, InputField } from '@/components/ui'
import Icon from '@/components/Icon'
import TopTabs from '@/components/Toptabs'
import TokenList from '@/components/TokenList'
import { jsTheme } from '@/theme/jstheme'

export default function Main({ navigation }) {
    const dispatch = useDispatch()
    const theme = useSelector((state) => state.user.theme)
    const { t, i18n } = useTranslation()
    const [isVisibleChainSelector, setIsVisibleChainSelector] = useState(false)
    const dropdownSelectorOpen = () => {
        setIsVisibleChainSelector(true)
    }
    const dropdownSelectorClose = () => {
        setIsVisibleChainSelector(false)
    }
    const tabs = [
        t('swaptrade_market_item_favorites'),
        t('commonall_enterfield_title_token'),
        t('dela_stonks100'),
    ]
    return (
        <TouchableWithoutFeedback onPress={() => setIsVisibleChainSelector(false)}>
            <SafeAreaView className="w-full h-full">
                <View className="h-full w-full bg-[--bg-color] px-4">
                    <Input
                        className="border-0 mb-4 rounded-3xl bg-[--color-background-primary100]"
                        variant="outline"
                        size="md"
                        isDisabled={false}
                        isInvalid={false}
                        isReadOnly={false}
                    >
                        <Icon size={20} className="ml-4 text-[--color-text]" icon="&#xe620;" />
                        <InputField
                            className="text-[--color-text-subtle]"
                            placeholderTextColor={
                                theme == 'dark'
                                    ? jsTheme.dark.colorTextSubtle
                                    : jsTheme.light.colorTextSubtle
                            }
                            placeholder={t(
                                'swaptrade_modal_select_crypto_input_placeholder_search_name_or_address',
                            )}
                        />
                    </Input>
                    <TopTabs tabs={tabs}>
                        <TokenList
                            isVisibleChainSelector={isVisibleChainSelector}
                            dropdownSelectorOpen={dropdownSelectorOpen}
                            dropdownSelectorClose={dropdownSelectorClose}
                        />
                        <TokenList
                            isVisibleChainSelector={isVisibleChainSelector}
                            dropdownSelectorOpen={dropdownSelectorOpen}
                            dropdownSelectorClose={dropdownSelectorClose}
                        />
                        <TokenList
                            isVisibleChainSelector={isVisibleChainSelector}
                            dropdownSelectorOpen={dropdownSelectorOpen}
                            dropdownSelectorClose={dropdownSelectorClose}
                        />
                    </TopTabs>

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
                            <Pressable onPress={() => dispatch(setLanguage('zh'))}>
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
                            <Pressable onPress={() => dispatch(setLanguage('en'))}>
                                <View>
                                    <Text>en</Text>
                                </View>
                            </Pressable>
                            <Pressable onPress={() => dispatch(setLanguage('ko'))}>
                                <View>
                                    <Text>ko</Text>
                                </View>
                            </Pressable>
                            <View>
                                <Button
                                    onPress={() => navigation.navigate('Other')}
                                    title="跳转"
                                ></Button>
                            </View>
                        </View>
                    </View>
                </View>
            </SafeAreaView>
        </TouchableWithoutFeedback>
    )
}
