import React, { useRef, useState, useEffect, use } from 'react'
import {
    Text,
    View,
    TouchableWithoutFeedback,
    TouchableOpacity,
    StyleSheet,
    FlatList,
    Button,
} from 'react-native'
import { useAppKit } from '@reown/appkit-wagmi-react-native'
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
import TouchableSwitch from '@/components/TouchableSwitch'
import { transact, Web3MobileWallet } from '@solana-mobile/mobile-wallet-adapter-protocol-web3js'
import * as Linking from 'expo-linking'
import fav from '../../../assets/icon.png'

const address = '0x123...abc'
const message = '请签名登录'

export const APP_IDENTITY = {
    name: 'mystks',
    uri: 'https://mystonks.org',
    icon: fav, // Full path resolves to https://yourdapp.com/favicon.ico
}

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
    const { open, close } = useAppKit()
    const theme = useSelector((state) => state.user.theme)
    const navigation = useNavigation()
    const bottomCardRef = useRef(null)
    const [themeType, setThemeType] = useState(false)
    const language = useSelector((state) => state.user.language)
    const [currentLanguage, setCurrentLanguage] = useState(language || 'en')
    const [languageTitleText, setLanguageTitleText] = useState('')

    const onSwitchChange = () => {
        if (theme == 'light') {
            dispatch(setTheme('dark'))
            setThemeType(true)
        } else {
            dispatch(setTheme('light'))
            setThemeType(false)
        }
    }

    const connectWellet = async () => {
        // const deepLink = `okx://wallet/dapp_sign?type=personal_sign&message=${
        //     message
        // }&address=${address}`

        // Linking.openURL(deepLink)
        const authorizationResult = await transact(async (wallet) => {
            const authorizationResult = await wallet.authorize({
                cluster: 'solana:devnet',
                identity: APP_IDENTITY,
            })

            /* After approval, signing requests are available in the session. */

            return authorizationResult
        })

        console.log('Connected to: ' + authorizationResult.accounts[0].address)
    }

    const handlePressOpen = () => {
        bottomCardRef.current?.open()
    }
    const handlePressclose = () => {
        bottomCardRef.current?.close()
    }

    const setLanguageTitle = () => {
        const foundLanguage = languageList.find((lang) => lang.id === currentLanguage)
        setLanguageTitleText(foundLanguage.title)
    }

    useEffect(() => {
        setLanguageTitle()

        switch (currentLanguage) {
            case 'zh':
                dispatch(setLanguage('zh'))
                break
            case 'en':
                dispatch(setLanguage('en'))
                break
            case 'ko':
                dispatch(setLanguage('ko'))
                break
            case 'ja':
                dispatch(setLanguage('ja'))
                break
            case 'zh-TW':
                dispatch(setLanguage('zh-TW'))
                break
            case 'ru':
                dispatch(setLanguage('ru'))
                break

            default:
                dispatch(setLanguage('en'))
                break
        }
    }, [currentLanguage])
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
            <VStack className="flex-1 px-4 mt-4">
                <TouchableOpacity
                    className="w-full h-12 rounded-full px-4 bg-[--color-text] items-center justify-center "
                    onPress={() => {
                        // open({ view: 'Account' })
                        // open({ view: 'Connect' })
                        connectWellet()
                    }}
                >
                    <Text className="text-[--color-text-high] text-lg">连接钱包</Text>
                </TouchableOpacity>
                <View>
                    <TouchableOpacity>
                        <Text className="text-[--color-text] font-medium text-lg mt-8">行情</Text>
                    </TouchableOpacity>
                    <TouchableOpacity>
                        <Text className="text-[--color-text] font-medium text-lg mt-8">跨链桥</Text>
                    </TouchableOpacity>
                    <TouchableOpacity>
                        <Text className="text-[--color-text] font-medium text-lg mt-8">签到</Text>
                    </TouchableOpacity>
                    <TouchableOpacity>
                        <Text className="text-[--color-text] font-medium text-lg mt-8">
                            关于STONKS
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handlePressOpen}>
                        <Text className="text-[--color-text] font-medium text-lg mt-8">
                            {languageTitleText}
                        </Text>
                    </TouchableOpacity>
                    <View className="flex-row items-center justify-between mt-8">
                        <Text className="text-[--color-text] font-medium text-lg">深色模式</Text>
                        <TouchableSwitch
                            containerWidth={50}
                            containerHeight={24}
                            toggleSize={22}
                            travelDistance={27}
                            isChecked={themeType}
                            onToggle={onSwitchChange}
                        ></TouchableSwitch>
                    </View>
                </View>
                <BottomCard ref={bottomCardRef} snapPoints={['100%']}>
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
                                setCurrentLanguage(item.id)
                                setLanguageTitle(item.id)
                            }}
                            key={item.id}
                        >
                            <Text
                                className={`${currentLanguage == item.id ? 'text-[--color-text] font-medium' : 'text-[--color-text-weak]'} text-lg`}
                            >
                                {item.title}
                            </Text>
                            {currentLanguage == item.id && (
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
