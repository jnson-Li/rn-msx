import React, { useRef, useState, useEffect } from 'react'
import {
    Text,
    View,
    TouchableWithoutFeedback,
    TouchableOpacity,
    StyleSheet,
    FlatList,
} from 'react-native'
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context'
import Icon from '@/components/Icon'
import { useSelector, useDispatch } from 'react-redux'
import { Image } from 'expo-image'
import { HStack, VStack } from '@/components/ui'
import { useNavigation } from '@react-navigation/core'
import BottomCard from '@/components/BottomCard'
import { setTheme, setLanguage } from '@/store/slices/userslices'
import logo from '@/assets/images/other-logo.png'
import logoDark from '@/assets/images/other-logo-dark.png'
import avatar from '@/assets/images/avatar.png'
import { useTranslation } from 'react-i18next'

const languageList = [
    {
        id: 'zh',
        title: '简体中文',
    },
    {
        id: 'en',
        title: 'English',
    },
    {
        id: 'ko',
        title: '한국인',
    },
    {
        id: 'ja',
        title: '日本語',
    },
    {
        id: 'ru',
        title: 'Việt Nam',
    },
    {
        id: 'zh-TW',
        title: '繁體中文',
    },
]
const HomeDrawer = () => {
    const dispatch = useDispatch()
    const { theme, language, userInfo } = useSelector((state) => state.user)
    const navigation = useNavigation()
    const bottomCardRef = useRef(null)
    const { t, i18n } = useTranslation()

    // const connectWellet = async () => {
    //     const deepLink = `okx://wallet/dapp_sign?type=personal_sign&message=${
    //         message
    //     }&address=${address}`

    //     Linking.openURL(deepLink)
    // }

    const handlePressOpen = () => {
        bottomCardRef.current?.open()
    }
    const handlePressclose = () => {
        bottomCardRef.current?.close()
    }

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
                        source={avatar}
                        style={{
                            width: 54,
                            height: 54,
                            borderRadius: 30,
                        }}
                        contentFit="contain"
                    />
                    <View className="flex flex-col justify-start gap-2 ">
                        <Text className="text-[--color-text] font-medium ">{userInfo?.email}</Text>
                        <View
                            style={{
                                borderRadius: 20,
                                borderWidth: 1,
                                padding: 4,
                                borderColor: '#3B8356',
                                alignSelf: 'flex-start',
                            }}
                        >
                            <Text className="text-[--color-text-up] text-[12px] ">已认证</Text>
                        </View>
                    </View>
                </HStack>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <Icon size={20} className="text-[--color-text]" icon="&#xe657;" />
                </TouchableOpacity>
            </HStack>
            <VStack className="flex-1 px-4 mt-4">
                <VStack className="w-full">
                    <TouchableOpacity
                        className="flex-row items-center justify-between mt-8"
                        onPress={() => {
                            navigation.push('NotificationsModel')
                        }}
                    >
                        <Text className="text-[--color-text] font-medium text-lg">消息通知</Text>
                        <Icon size={20} className="text-[--color-text]" icon="&#xe657;" />
                    </TouchableOpacity>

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
                        <Text className="text-[--color-text] font-medium text-lg">安全中心</Text>
                        <Icon size={20} className="text-[--color-text]" icon="&#xe657;" />
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={handlePressOpen}
                        className="flex-row items-center justify-between mt-8"
                    >
                        <Text className="text-[--color-text] font-medium text-lg">
                            {t('commonall_title_tab_language')}
                        </Text>
                        <HStack className="items-center gap-2">
                            <Text className="text-[--color-text-subtle]">{language?.title}</Text>
                            <Icon size={20} className="text-[--color-text]" icon="&#xe657;" />
                        </HStack>
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={() => navigation.push('ChangeTopic')}
                        className="flex-row items-center justify-between mt-8"
                    >
                        <Text className="text-[--color-text] font-medium text-lg">主题模式</Text>
                        <Icon size={20} className="text-[--color-text]" icon="&#xe657;" />
                    </TouchableOpacity>
                    <TouchableOpacity
                        className="flex-row items-center justify-between mt-8"
                        onPress={() => {
                            navigation.push('About')
                        }}
                    >
                        <Text className="text-[--color-text] font-medium text-lg">关于STONKS</Text>
                        <Icon size={20} className="text-[--color-text]" icon="&#xe657;" />
                    </TouchableOpacity>
                </VStack>
                <BottomCard ref={bottomCardRef} snapPoints={['50%']}>
                    <HStack className="justify-between w-full px-4">
                        <Text className="text-[--color-text] font-medium text-lg">切换语言</Text>
                        <TouchableOpacity onPress={() => handlePressclose()}>
                            <Icon size={20} className=" text-[--color-text]" icon="&#xe63e;" />
                        </TouchableOpacity>
                    </HStack>
                    <View className="border-b my-4 border-[--color-background-primary100]"></View>
                    {languageList.map((item) => (
                        <TouchableOpacity
                            className="w-full h-12 flex-row justify-between items-center px-4 bg-[--bg-color] "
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
                                <Icon size={20} className=" text-[--color-text]" icon="&#xe65c;" />
                            )}
                        </TouchableOpacity>
                    ))}
                </BottomCard>
            </VStack>
        </SafeAreaView>
    )
}

export default HomeDrawer
