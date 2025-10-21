import React, { useRef, useState, useEffect } from 'react'
import { Text, View, TouchableOpacity, StyleSheet } from 'react-native'
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context'
import Icon from '@/components/Icon'
import { useSelector, useDispatch } from 'react-redux'
import { Image } from 'expo-image'
import { HStack, VStack } from '@/components/ui'
import { useNavigation } from '@react-navigation/core'
import { setTheme, setLanguage } from '@/store/slices/userslices'
import logo from '@/assets/images/other-logo.png'
import logoDark from '@/assets/images/other-logo-dark.png'
import { useTranslation } from 'react-i18next'
import { obfuscateEmail } from '@/utils/utils'
import BottomDrawer from '@/components/BottomDrawer'
import { languageList } from '@/assets/locales/language'

const HomeDrawer = () => {
    const dispatch = useDispatch()
    const { theme, language, userInfo } = useSelector((state) => state.user)
    const navigation = useNavigation()
    // const bottomCardRef = useRef(null)
    const { t, i18n } = useTranslation()

    // const [languageModal, setLanguageModal] = useState(false)
    console.log('[ HomeDrawerlanguage ] >', language)
    // const connectWellet = async () => {
    //     const deepLink = `okx://wallet/dapp_sign?type=personal_sign&message=${
    //         message
    //     }&address=${address}`

    //     Linking.openURL(deepLink)
    // }

    // const handlePressOpen = () => {
    //     setLanguageModal(true)
    // }
    // const handlePressclose = () => {
    //     setLanguageModal(false)
    // }

    return (
        <SafeAreaView className="w-full h-full">
            <HStack className="w-full bg-[--bg-color] items-center justify-between  px-4">
                <Image
                    source={theme == 'light' ? logo : logoDark}
                    style={{
                        width: 160,
                        height: 48,
                    }}
                    contentFit="contain"
                />
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <Icon size={20} className=" text-[--color-text]" icon="&#xe63e;" />
                </TouchableOpacity>
            </HStack>

            <View className="border-b border-[--color-background-primary100]"></View>

            <HStack className="w-full mt-6 bg-[--bg-color] items-center justify-between  px-4">
                <HStack className="items-center gap-4">
                    <Image
                        source={
                            'https://api.dicebear.com/9.x/identicon/svg?seed=' + userInfo?.email
                        }
                        style={{
                            width: 54,
                            height: 54,
                            borderRadius: 30,
                        }}
                        contentFit="contain"
                    />
                    <View className="flex flex-col justify-start gap-2 ">
                        <Text className="text-[--color-text] font-medium ">
                            {obfuscateEmail(userInfo?.email)}
                        </Text>
                    </View>
                </HStack>
            </HStack>
            <VStack className="flex-1 px-4 mt-4">
                <VStack className="w-full">
                    {/* <TouchableOpacity
                        className="flex-row items-center justify-between mt-8"
                        onPress={() => {
                            navigation.push('NotificationsModel')
                        }}
                    >
                        <Text className="text-[--color-text] font-medium text-lg">消息通知</Text>
                        <Icon size={20} className="text-[--color-text]" icon="&#xe657;" />
                    </TouchableOpacity> */}

                    {/* <TouchableOpacity className="flex-row items-center justify-between mt-8">
                        <Text className="text-[--color-text] font-medium text-lg">签到</Text>
                        <Icon size={20} className="text-[--color-text]" icon="&#xe657;" />
                    </TouchableOpacity> */}
                    <TouchableOpacity
                        className="flex-row items-center justify-between mt-8"
                        onPress={() => {
                            navigation.push('AccountSecurity')
                        }}
                    >
                        <Text className="text-[--color-text] font-medium text-lg">
                            {t('security_center_title')}
                        </Text>
                        <Icon size={20} className="text-[--color-text]" icon="&#xe657;" />
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={() => navigation.push('ChangeLanguage')}
                        className="flex-row items-center justify-between mt-8"
                    >
                        <Text className="text-[--color-text] font-medium text-lg">
                            {t('commonall_title_tab_language')}
                        </Text>
                        <HStack className="items-center gap-2">
                            <Text
                                className="text-[--color-text-subtle]"
                                style={{
                                    textAlignVertical: 'bottom',
                                    includeFontPadding: false,
                                    height: 18,
                                    fontSize: 14,
                                }}
                            >
                                {language?.title}
                            </Text>
                            <Icon size={20} className="text-[--color-text]" icon="&#xe657;" />
                        </HStack>
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={() => navigation.push('ChangeTopic')}
                        className="flex-row items-center justify-between mt-8"
                    >
                        <Text className="text-[--color-text] font-medium text-lg">
                            {t('trade_charts_select_btn_rightmenu_theme')}
                        </Text>
                        <Icon size={20} className="text-[--color-text]" icon="&#xe657;" />
                    </TouchableOpacity>
                    <TouchableOpacity
                        className="flex-row items-center justify-between mt-8"
                        onPress={() => {
                            navigation.push('About')
                        }}
                    >
                        <Text className="text-[--color-text] font-medium text-lg">
                            {t('stonks_about_us')}
                        </Text>
                        <Icon size={20} className="text-[--color-text]" icon="&#xe657;" />
                    </TouchableOpacity>
                </VStack>

                {/* <BottomDrawer
                    title={t('commonall_title_tab_language')}
                    isOpen={languageModal}
                    snapPoints={50}
                    close={() => {
                        handlePressclose()
                    }}
                >
                    <VStack className="w-full h-full ">
                        {languageList.map((item) => (
                            <TouchableOpacity
                                className="w-full h-12 flex-row justify-between items-center bg-[--bg-color] "
                                onPress={() => {
                                    dispatch(setLanguage(item))
                                }}
                                key={item.id}
                            >
                                <Text
                                    className={`${language.id == item.id ? 'text-[--color-text] font-medium' : 'text-[--color-text-weak]'} text-lg`}
                                >
                                    {item.title}
                                </Text>
                                {language.id == item.id && (
                                    <Icon
                                        size={20}
                                        className=" text-[--color-text]"
                                        icon="&#xe65c;"
                                    />
                                )}
                            </TouchableOpacity>
                        ))}
                    </VStack>
                </BottomDrawer> */}
            </VStack>
        </SafeAreaView>
    )
}

export default HomeDrawer
