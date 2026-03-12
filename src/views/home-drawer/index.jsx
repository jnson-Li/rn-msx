import React, { useRef, useState, useEffect } from 'react'
import { Text, View, TouchableOpacity, StyleSheet } from 'react-native'
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context'
import Icon from '@/components/Icon'
import { useSelector, useDispatch } from 'react-redux'
import { Image } from 'expo-image'
import { HStack, VStack } from '@/components/ui'
import { useNavigation } from '@react-navigation/core'
import { setTheme, setLanguage } from '@/store/slices/userslices'
// import logo from '@/assets/images/other-logo.png'
// import logoDark from '@/assets/images/other-logo-dark.png'
import logoDark from '../../../assets/launchDarkSmall.png'
import logo from '../../../assets/launchLightSmall.png'
import { useTranslation } from 'react-i18next'
import { obfuscateEmail } from '@/utils/utils'
import BottomDrawer from '@/components/BottomDrawer'
import { Button, ButtonText, ButtonSpinner, ButtonIcon, ButtonGroup } from '@/components/ui/button'

import AlignAndroidText from '@/components/AlignAndroidText'
import { Heading } from '@/components/ui/heading'
import { Icon as GUIcon, CloseIcon } from '@/components/ui/icon'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { clearUser } from '@/store/slices/userslices'

import {
    Modal,
    ModalBackdrop,
    ModalContent,
    ModalCloseButton,
    ModalHeader,
    ModalBody,
    ModalFooter,
} from '@/components/ui/modal'
const HomeDrawer = () => {
    const dispatch = useDispatch()
    const { theme, language, userInfo, isLoggedIn } = useSelector((state) => state.user)
    const navigation = useNavigation()
    // const bottomCardRef = useRef(null)
    const { t, i18n } = useTranslation()
    const [logOutModal, setLogOutModal] = useState(false)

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
    const logOut = async () => {
        dispatch(clearUser())
        await AsyncStorage.removeItem('token')
        navigation.reset({
            index: 0,
            routes: [{ name: 'Login' }],
        })
    }
    return (
        <SafeAreaView className="w-full h-full">
            <HStack className="w-full bg-[--bg-color] items-center justify-between  px-4">
                <Image
                    source={theme == 'light' ? logo : logoDark}
                    style={{
                        width: 100,
                        height: 30,
                        marginVertical: 10,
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
                            <AlignAndroidText
                                className="text-[--color-text-subtle]"
                                style={{
                                    fontSize: 12,
                                }}
                            >
                                {language?.title}
                            </AlignAndroidText>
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

                {isLoggedIn && (
                    <Button
                        className={`w-full h-14 mt-20 rounded-lg bg-[--btn-bg-color] px-4  items-center justify-center`}
                        onPress={() => {
                            setLogOutModal(true)
                        }}
                    >
                        <ButtonText className="text-[--color-text-high] text-lg">
                            {t('log_out')}
                        </ButtonText>
                    </Button>
                )}
                <Modal
                    isOpen={logOutModal}
                    onClose={() => {
                        setLogOutModal(false)
                    }}
                    size="md"
                >
                    <ModalBackdrop className="bg-[#222]" />
                    <ModalContent className="bg-[--bg-color] border-0">
                        <ModalHeader>
                            <Heading size="md" className="text-[--color-text]">
                                {t('log_out')}
                            </Heading>
                            <ModalCloseButton>
                                <GUIcon
                                    as={CloseIcon}
                                    size="md"
                                    className="stroke-background-400 group-[:hover]/modal-close-button:stroke-background-700 group-[:active]/modal-close-button:stroke-background-900 group-[:focus-visible]/modal-close-button:stroke-background-900"
                                />
                            </ModalCloseButton>
                        </ModalHeader>
                        <ModalBody className="py-6">
                            <Text className="text-[--color-text] font-bold text-[18px] ">
                                {t('log_out_tip')}
                            </Text>
                        </ModalBody>
                        <ModalFooter>
                            <Button
                                onPress={() => {
                                    setLogOutModal(false)
                                }}
                            >
                                <ButtonText className="text-[--color-text]">
                                    {t('colisting_general_btn_cancel')}
                                </ButtonText>
                            </Button>
                            <Button
                                className="ml-2 border rounded-full"
                                onPress={() => {
                                    logOut()
                                }}
                            >
                                <ButtonText className="text-[--color-text-error]">
                                    {t('ok_component_okline_common_confirm')}
                                </ButtonText>
                            </Button>
                        </ModalFooter>
                    </ModalContent>
                </Modal>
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
