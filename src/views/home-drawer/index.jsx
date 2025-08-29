import React, { useRef, useState, useEffect, useContext, use } from 'react'
import {
    Text,
    View,
    TouchableWithoutFeedback,
    TouchableOpacity,
    StyleSheet,
    FlatList,
    Button,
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
import TouchableSwitch from '@/components/TouchableSwitch'
import { AlertContext } from '@/layout/AlertContext'
import avatar from '@/assets/images/avatar.png'
import * as Linking from 'expo-linking'
import * as Google from 'expo-auth-session/providers/google'
import * as WebBrowser from 'expo-web-browser'
import Login from '../login'

WebBrowser.maybeCompleteAuthSession()

const address = '0x123...abc'
const message = '请签名登录'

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
    const theme = useSelector((state) => state.user.theme)
    const navigation = useNavigation()
    const { showAlert } = useContext(AlertContext)
    const [userInfo, setUserInfo] = useState({})
    const bottomCardRef = useRef(null)
    const [themeType, setThemeType] = useState(false)
    const language = useSelector((state) => state.user.language)
    const [currentLanguage, setCurrentLanguage] = useState(language || 'en')
    const [languageTitleText, setLanguageTitleText] = useState('')
    const [request, response, promptAsync] = Google.useAuthRequest({
        expoClientId: '32fcdd45-03db-4e48-9dfa-999bef44bc55',
        iosClientId: '864872186706-ho25oo1hklbkle74afgc6na2avq0nop0.apps.googleusercontent.com',
        androidClientId: '864872186706-63p98u4a0f4l8r26u5id3nk5n7vu4h7d.apps.googleusercontent.com',
        webClientId: '864872186706-bjh5hq3eqfd92q0cu37scechakb1eo5g.apps.googleusercontent.com',
    })
    console.log('[ langyage ] >', language)
    useEffect(() => {
        // console.log('HomePage', request, response)
        if (response?.type === 'success') {
            const { authentication } = response
            console.log('Access Token:', response.authentication.accessToken)
            // 使用 authentication.accessToken 获取用户信息
            fetchUserInfo(authentication.accessToken).catch((error) =>
                console.error('Fetch user failed:', error),
            )
        } else if (response?.type === 'error') {
            console.error('Google Auth Error:', response.error)
        }
    }, [response])

    const fetchUserInfo = async (token) => {
        const response = await fetch('https://www.googleapis.com/userinfo/v2/me', {
            headers: { Authorization: `Bearer ${token}` },
        })
        const userInfo = await response.json()
        if (userInfo.id) {
            console.log('谷歌登录成功', userInfo)
            showAlert('谷歌登录成功')
            setUserInfo(userInfo)
        }
    }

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
        const deepLink = `okx://wallet/dapp_sign?type=personal_sign&message=${
            message
        }&address=${address}`

        Linking.openURL(deepLink)
    }

    const handlePressOpen = () => {
        bottomCardRef.current?.open()
    }
    const handlePressclose = () => {
        bottomCardRef.current?.close()
    }

    // const setLanguageTitle = () => {
    //     const foundLanguage = languageList.find((lang) => lang.id === language)
    //     setLanguageTitleText(foundLanguage.title)
    // }

    // useEffect(() => {
    //     setLanguageTitle()

    //     switch (language) {
    //         case 'zh':
    //             dispatch(setLanguage('zh'))
    //             break
    //         case 'en':
    //             dispatch(setLanguage('en'))
    //             break
    //         case 'ko':
    //             dispatch(setLanguage('ko'))
    //             break
    //         case 'ja':
    //             dispatch(setLanguage('ja'))
    //             break
    //         case 'zh-TW':
    //             dispatch(setLanguage('zh-TW'))
    //             break
    //         case 'ru':
    //             dispatch(setLanguage('ru'))
    //             break

    //         default:
    //             dispatch(setLanguage('en'))
    //             break
    //     }
    // }, [language])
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
                {/* <Login /> */}
                {userInfo?.id ? (
                    <VStack>
                        <HStack className="w-full bg-[--bg-color] items-center gap-2 px-4">
                            <Image
                                source={userInfo?.picture || avatar}
                                style={{
                                    width: 50,
                                    height: 50,
                                    borderRadius: 30,
                                }}
                                contentFit="contain"
                            />
                            <VStack>
                                <Text className="text-[--color-text] text-lg">
                                    姓名：{userInfo?.name}
                                </Text>
                                <Text className="text-[--color-text] text-lg">
                                    ID：{userInfo?.id}
                                </Text>
                            </VStack>
                        </HStack>
                        <TouchableOpacity
                            disabled={!request}
                            className="items-center justify-center mt-6  border border-[--color-text] w-full h-12 px-4 rounded-full "
                            onPress={() => {
                                setUserInfo({})
                            }}
                        >
                            <Text className="text-[--color-text] text-lg">退出登录</Text>
                        </TouchableOpacity>
                    </VStack>
                ) : (
                    <TouchableOpacity
                        disabled={!request}
                        className="items-center justify-center  border border-[--color-text] w-full h-12 px-4 rounded-full "
                        onPress={() => {
                            // open({ view: 'Account' })
                            // open({ view: 'Connect' })
                            // connectWellet()
                            promptAsync()
                        }}
                    >
                        <Text className="text-[--color-text] text-lg">Google 登录</Text>
                    </TouchableOpacity>
                )}
                <View>
                    <TouchableOpacity
                        onPress={() => {
                            navigation.navigate('NotificationsModel')
                        }}
                    >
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
                            {language?.title}
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={() => navigation.navigate('ChangeTopic')}
                        className="flex-row items-center justify-between mt-8"
                    >
                        <Text className="text-[--color-text] font-medium text-lg">主题模式</Text>
                        {/* <TouchableSwitch
                            containerWidth={50}
                            containerHeight={24}
                            toggleSize={22}
                            travelDistance={27}
                            isChecked={themeType}
                            onToggle={onSwitchChange}
                        ></TouchableSwitch> */}
                    </TouchableOpacity>
                </View>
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
