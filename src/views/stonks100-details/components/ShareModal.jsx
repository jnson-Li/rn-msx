import { View, Text, TouchableOpacity, ScrollView } from 'react-native'
import { useState, useRef, useEffect, useContext, useCallback } from 'react'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import Icon from '@/components/Icon'
import { useTranslation } from 'react-i18next'
import { addressAbbreviationOther } from '@/utils/utils'
import { getInviteCode } from '@/api/invite.js'
import { Image } from 'expo-image'
import ShareLogo2 from '@/assets/images/share/share-logo2.png'
import logo from '@/assets/images/logo-dark.png'
import QRCode from 'react-native-qrcode-svg'
import ViewShot from 'react-native-view-shot'
import * as MediaLibrary from 'expo-media-library'
import * as Linking from 'expo-linking'
import { Heading } from '@/components/ui/heading'
import { Icon as GUIcon, CloseIcon } from '@/components/ui/icon'
import { Button, ButtonText } from '@/components/ui/button'
// import * as Sharing from 'expo-sharing'
import { useToast } from '@/hooks/useToast.jsx'
import useCopyText from '@/hooks/useCopyText'
import crashlytics from '@react-native-firebase/crashlytics'

import {
    Modal,
    ModalBackdrop,
    ModalContent,
    ModalCloseButton,
    ModalHeader,
    ModalBody,
    ModalFooter,
} from '@/components/ui/modal'

const ShareModal = ({ route }) => {
    const [status, requestPermission] = MediaLibrary.usePermissions()
    const toast = useToast()

    const { copyToClipboard } = useCopyText()

    const shareInfo = route.params
    const { t } = useTranslation()

    const [url, setUrl] = useState('')
    const [showModal, setShowModal] = useState(false)

    const imageRef = useRef(null)
    useEffect(() => {
        getUsTradeCode()
    }, [])

    // const moreHandle = async () => {
    //     try {
    //         const res = await Sharing.isAvailableAsync()
    //         const localUri = await imageRef.current.capture()
    //         if (res) {
    //             await Sharing.shareAsync(`file://${localUri}`)
    //         } else {
    //             console.error('Sharing is not available on this platform.')
    //             crashlytics().recordError('Sharing is not available on this platform.')
    //         }
    //     } catch (error) {
    //         console.log(error)
    //     }
    // }

    const checkHandle = () => {
        if (status === null || (status?.canAskAgain && status?.accessPrivileges == 'none')) {
            requestPermission()
        } else if (!status?.granted) {
            setShowModal(true)
        } else if (status?.granted) {
            onSaveImageAsync()
        }
    }

    const onSaveImageAsync = async () => {
        crashlytics().log('下载分享二维码')
        try {
            const localUri = await imageRef.current.capture()
            await MediaLibrary.saveToLibraryAsync(`file://${localUri}`)
            if (localUri) {
                toast.show({
                    message: t('picture_saved__album'),
                    type: 'success',
                    duration: 2000,
                    position: 'top',
                    offset: -80,
                })
            }
        } catch (e) {
            console.error('保存分享错误', e)
            crashlytics().recordError(error)
        }
    }
    const getUsTradeCode = async () => {
        crashlytics().log('获取分享二维码')
        try {
            const usTradeCode = await getInviteCode()
            if (usTradeCode.extra.code == 0) {
                const currentUrl = `${process.env.EXPO_PUBLIC_VITE_API_PATH}?code=${usTradeCode.data}`
                setUrl(currentUrl)
            }
        } catch (error) {
            crashlytics().recordError(error)
        }
    }

    const handleCopyLink = () => {
        if (!url) return

        copyToClipboard(url)
    }

    const handleNavigate = async (to) => {
        try {
            switch (to) {
                case 'X':
                    await Linking.openURL(
                        `https://x.com/intent/post?text=${encodeURIComponent(url)}`,
                    )
                    break
                case 'Telegram':
                    await Linking.openURL(
                        `https://t.me/share/url?text=MYSTONKS&url=${encodeURIComponent(url)}`,
                    )
                    break
                default:
                    break
            }
        } catch (error) {
            console.error('跳转失败:', error)
        }
    }

    return (
        <VStack className="flex-1 px-4 mt-6">
            <ViewShot ref={imageRef} options={{ format: 'jpg', quality: 0.9 }}>
                <VStack className=" rounded-[12px] bg-black relative ">
                    <HStack className="items-center justify-between px-4">
                        <View className="flex items-center justify-start gap-[8px]">
                            <Image
                                source={logo}
                                style={{
                                    width: 160,
                                    height: 50,
                                }}
                                contentFit="contain"
                            />
                        </View>
                        <Text className="text-[#fff]">
                            {/* {addressAbbreviationOther(address, 6, 4)} */}
                        </Text>
                    </HStack>
                    <HStack className="items-center justify-center w-full">
                        <View className="flex flex-col justify-center gap-4">
                            <VStack>
                                <Text className="text-[18px] text-[#fff] font-[600]">
                                    {`${shareInfo.tokenKey} ${t('swaptrade_token_detail_label_pnl')}`}
                                </Text>
                                <Text
                                    className={`text-[28px] font-[600] ${
                                        Number(shareInfo.pnlRatio) < 0
                                            ? 'text-[--color-text-down]'
                                            : Number(shareInfo.pnlRatio) > 0
                                              ? 'text-[--color-text-up]'
                                              : 'text-[--color-text-weak]'
                                    }`}
                                >
                                    {`${
                                        Number(shareInfo.pnlRatio) > 0
                                            ? '+' + shareInfo.pnlRatio + '%'
                                            : Number(shareInfo.pnlRatio) < 0
                                              ? '-' + Math.abs(shareInfo.pnlRatio) + '%'
                                              : shareInfo.pnlRatio + '%'
                                    }`}
                                </Text>
                                <Text
                                    className={`text-[18px] font-[600] ${
                                        Number(shareInfo.pnlAmt) < 0
                                            ? 'text-[--color-text-down]'
                                            : Number(shareInfo.pnlAmt) > 0
                                              ? 'text-[--color-text-up]'
                                              : 'text-[--color-text-weak]'
                                    }`}
                                >
                                    {`${
                                        Number(shareInfo.pnlAmt) > 0
                                            ? '+$' + Number(shareInfo.pnlAmt).toFixed(2)
                                            : Number(shareInfo.pnlAmt) < 0
                                              ? '-$' + Math.abs(Number(shareInfo.pnlAmt)).toFixed(2)
                                              : '$' + Number(shareInfo.pnlAmt).toFixed(2)
                                    }`}
                                </Text>
                            </VStack>
                            <VStack className=" gap-[12px]">
                                <VStack>
                                    <Text className="text-[--color-text-subtle]">
                                        {`${t('swaptrade_token_detail_item_balance')} `}
                                    </Text>
                                    <Text className="text-[#fff]">{`${shareInfo.balance}`}</Text>
                                </VStack>
                                <VStack>
                                    <Text className="text-[--color-text-subtle]">
                                        {`${t('stonks_current_price')} `}
                                    </Text>
                                    <Text className="text-[#fff]">{`$${shareInfo.price}`}</Text>
                                </VStack>
                                <VStack>
                                    <Text className="text-[--color-text-subtle]">
                                        {`${t('stonks_position_value')} `}
                                    </Text>
                                    <Text className="text-[#fff]">{`$${shareInfo.amtTotal}`}</Text>
                                </VStack>
                            </VStack>
                            {/* <View className="mb-[45px] xl:text-[10px]">
                                <Text className="text-[--color-text-subtle] text-nowrap">
                                    {`${t('stonks_join_mystonks_link')}`}
                                </Text>
                                <Text className="text-[#fff]">{url}</Text>
                            </View> */}
                        </View>

                        <Image
                            source={ShareLogo2}
                            style={{
                                width: '65%',
                                height: 330,
                            }}
                            contentFit="contain"
                        />
                    </HStack>
                    {url != '' && (
                        <View className="absolute p-2 bg-white rounded-md right-4 bottom-4">
                            <QRCode
                                value={url}
                                size={80}
                                style={{ height: '88px', width: '88px' }}
                                level="M"
                            />
                        </View>
                    )}
                </VStack>
            </ViewShot>
            <VStack className="mt-4">
                <View className="flex flex-col gap-[8px]">
                    <Text className="text-[--color-text-subtle]">{`${t('stonks_share_allow_click')}${
                        shareInfo.tokenKey
                    }`}</Text>
                    <Text className="px-2 py-2 my-4 bg-[--color-background-primary50] text-[--color-text-subtle]">
                        {url}
                    </Text>
                </View>
                <HStack className=" items-start gap-[16px]">
                    <View className="flex flex-col gap-[4px] items-center">
                        <TouchableOpacity
                            className="flex items-center justify-center w-[44px] h-[44px] border-[--color-border-line] border rounded-full cursor-pointer"
                            onPress={() => {
                                checkHandle()
                            }}
                        >
                            <Icon className=" text-[--color-text]" size={24} icon="&#xe64e;" />
                        </TouchableOpacity>
                        <Text className="text-[--color-text-subtle] text-[12px] text-nowrap">
                            {`${t('swaptrade_share_text_save_image')}`}
                        </Text>
                    </View>
                    <View className="flex flex-col gap-[4px] items-center">
                        <TouchableOpacity
                            className="flex items-center justify-center w-[44px] h-[44px] border-[--color-border-line] border rounded-full"
                            onPress={handleCopyLink}
                        >
                            <Icon className=" text-[--color-text]" size={24} icon="&#xe64d;" />
                        </TouchableOpacity>
                        <Text className="text-[--color-text-subtle] text-[12px] text-nowrap">
                            {`${t('commonall_enterfield_btn_copy_link')}`}
                        </Text>
                    </View>
                    <View className="flex flex-col gap-[4px] items-center">
                        <TouchableOpacity
                            className="flex items-center justify-center w-[44px] h-[44px]  rounded-full bg-[--color-text]"
                            onPress={() => handleNavigate('X')}
                        >
                            <Icon className=" text-[--bg-color]" size={24} icon="&#xe64f;" />
                        </TouchableOpacity>
                        <Text className="text-[--color-text-subtle] text-[12px] text-nowrap">
                            X
                        </Text>
                    </View>
                    <View className="flex flex-col gap-[4px] items-center">
                        <TouchableOpacity
                            className="flex items-center justify-center w-[44px] h-[44px] rounded-full bg-[#51aae4]"
                            onPress={() => handleNavigate('Telegram')}
                        >
                            <Icon className="text-[--bg-color]" size={20} icon="&#xe650;" />
                        </TouchableOpacity>
                        <Text className="text-[--color-text-subtle] text-[12px] text-nowrap">
                            Telegram
                        </Text>
                    </View>
                    {/* <View className="flex flex-col gap-[4px] items-center">
                        <TouchableOpacity
                            className="flex items-center justify-center w-[44px] h-[44px] border-[--color-border-line] border rounded-full"
                            onPress={() => moreHandle()}
                        >
                            <Icon className="text-[--color-text]" size={20} icon="&#xe667;" />
                        </TouchableOpacity>
                        <Text className="text-[--color-text-subtle] text-[12px] text-nowrap">
                            {t('swaptrade_share_header_share')}
                        </Text>
                    </View> */}
                </HStack>
            </VStack>
            <Modal
                isOpen={showModal}
                onClose={() => {
                    setShowModal(false)
                }}
                size="md"
            >
                <ModalBackdrop className="bg-[#222]" />
                <ModalContent className="bg-[--bg-color] border-0">
                    <ModalHeader>
                        <Heading size="md" className="text-[--color-text]">
                            {t('no_permission')}
                        </Heading>
                        <ModalCloseButton>
                            <GUIcon
                                as={CloseIcon}
                                size="md"
                                className="stroke-background-400 group-[:hover]/modal-close-button:stroke-background-700 group-[:active]/modal-close-button:stroke-background-900 group-[:focus-visible]/modal-close-button:stroke-background-900"
                            />
                        </ModalCloseButton>
                    </ModalHeader>
                    <ModalBody>
                        <Text className="text-[--color-text]">
                            {t('common_permission_photograph')}
                        </Text>
                    </ModalBody>
                    <ModalFooter>
                        <Button
                            variant="outline"
                            action="secondary"
                            onPress={() => {
                                setShowModal(false)
                            }}
                        >
                            <ButtonText>{t('colisting_general_btn_cancel')}</ButtonText>
                        </Button>
                        <Button
                            onPress={() => {
                                setShowModal(false)
                                Linking.openSettings()
                            }}
                        >
                            <ButtonText>{t('trade_banner_btn_go_to_settings')}</ButtonText>
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>
        </VStack>
    )
}

export default ShareModal
