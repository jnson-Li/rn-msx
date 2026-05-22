import React, { useRef, forwardRef, useImperativeHandle, useState, useCallback } from 'react'
import { Dimensions, InteractionManager, Platform, Pressable, View } from 'react-native'
import SettingRow from '@/components/SettingRow'
import Icon from '@/components/Icon'
import ViewShot, { captureRef } from 'react-native-view-shot'
import { useTranslation } from 'react-i18next'
import { HStack, VStack } from '@/components/ui'
import { Image } from 'expo-image'
import logo from '@/assets/images/share/logo.png'
import bgPicTwo from '@/assets/images/share/newBgTwo.png'
import bgPicOne from '@/assets/images/share/newBgThree.png'
import bgPicThird from '@/assets/images/share/newBgOne.png'
import QRCode from 'react-native-qrcode-svg'
import * as MediaLibrary from 'expo-media-library'
import * as Linking from 'expo-linking'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import { useToast } from '@/hooks/useToast.jsx'
import { formatNumberWithCommasFixed2 } from '@/utils/utils.js'
import { scale, verticalScale, proportionalScale } from '@/utils/size-matters'
import { useSelector } from 'react-redux'
import PagerView from 'react-native-pager-view'
import {
    Actionsheet,
    ActionsheetBackdrop,
    ActionsheetContent,
    ActionsheetDragIndicator,
    ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet'
import {
    Modal,
    ModalBackdrop,
    ModalContent,
    ModalHeader,
    ModalBody,
    ModalFooter,
} from '@/components/ui/modal'
import { Button, ButtonText } from '@/components/ui/button'
import { Heading } from '@/components/ui/heading'
import ShareSaveIcon from '@/assets/icon/trade/ShareSaveIcon'
import AppText from '@/components/AppText'
import XIcon from '@/assets/icon/share/XIcon'
import TgIcon from '@/assets/icon/share/TgIcon'

const imgList = [bgPicOne, bgPicTwo, bgPicThird]
const SHARE_PAGER_HEIGHT = Platform.OS === 'ios' ? 440 : 450

const normalizeData = (data) => {
    const type = data.type ?? 'spot'
    if (type === 'futures') {
        return {
            type,
            tokenName: data.symbol,
            longFlag: data.longFlag,
            leverage: data.leverage,
            pnlAmt: data.pnl,
            coType: data.coType,
            pnlRatio: data.rateReturn,
            openPrice: data.avgPrice,
            latestPrice: data.markPrice,
            pricePrecision: data.pricePrecision,
        }
    }
    return {
        type: 'spot',
        tokenName: data.tokenKey,
        pnlAmt: data.pnlAmt,
        pnlRatio: data.pnlRatio,
        openPrice: data.costPrice,
        latestPrice: data.price,
        pricePrecision: data.pricePrecision,
    }
}

const ShareModal = ({}, ref) => {
    const [currentPosition, setCurrentPosition] = useState({})
    const [url, setUrl] = useState('')
    const [selectValue, setSelectValue] = useState('profit')
    const [currentIndex, setCurrentIndex] = useState(0)
    const [isOpen, setIsOpen] = useState(false)
    const toast = useToast()
    const imageRefList = useRef({})
    const imageRef = useRef(null)
    const pagerRef = useRef(null)
    const lastDotPressTimeRef = useRef(0)
    const { t, i18n } = useTranslation()
    const bottomCardPadding = scale(20)
    const cardWidth = Math.round(Dimensions.get('window').width - bottomCardPadding * 2)
    const items = [
        { label: t('stonks_share_modal_pnl'), value: 'profit' },
        { label: t('stonks_share_modal_rate'), value: 'profitRate' },
        { label: t('share_pnl_and_rate'), value: 'profitAndRate' },
    ]
    const [showPermissionModal, setShowPermissionModal] = useState(false)
    const { theme } = useSelector((state) => state.user)

    const closeShareSheet = useCallback(() => {
        setIsOpen(false)
        setShowPermissionModal(false)
    }, [])

    const openPermissionSettingsModal = useCallback(() => {
        setIsOpen(false)
        setShowPermissionModal(true)
    }, [])

    const getUsTradeCode = async () => {
        if (Platform.OS === 'android') {
            setUrl('https://play.google.com/store/apps/details?id=com.msx.exapp')
        } else if (Platform.OS === 'ios') {
            setUrl('https://apps.apple.com/us/app/msx-buy-bitcoin-crypto/id6759999989')
        } else {
            setUrl(process.env.EXPO_PUBLIC_VITE_API_PATH || '')
        }
    }

    const onSaveImageAsync = async () => {
        try {
            const targetRef = imageRefList.current?.[currentIndex] ?? imageRef.current
            if (!targetRef?.capture) {
                toast.show({ message: t('commonall_error_toast') })
                return
            }

            await new Promise((resolve) => InteractionManager.runAfterInteractions(() => resolve()))
            await new Promise((resolve) => requestAnimationFrame(() => resolve()))
            await new Promise((resolve) => setTimeout(resolve, 80))

            const localUri = await Promise.race([
                captureRef(targetRef, {
                    format: 'png',
                    quality: 0.95,
                    result: 'tmpfile',
                }),
                new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('capture_timeout')), 5000),
                ),
            ])
            if (!localUri) {
                toast.show({ message: t('commonall_error_toast') })
                return
            }

            const assetUri = localUri.startsWith('file://') ? localUri : `file://${localUri}`
            await MediaLibrary.saveToLibraryAsync(assetUri)

            toast.show({
                message: t('picture_saved__album'),
                type: 'success',
                duration: 2000,
                position: 'center',
                offset: -80,
            })
        } catch (e) {
            console.error('保存分享错误', e)
            toast.show({ message: t('commonall_error_toast') })
        }
    }

    const ensureSavePhotoPermission = async () => {
        try {
            const currentPermission = await MediaLibrary.getPermissionsAsync(true)
            if (currentPermission.granted) return true

            if (currentPermission.canAskAgain === false) {
                openPermissionSettingsModal()
                return false
            }

            const requestedPermission = await MediaLibrary.requestPermissionsAsync(true)
            if (requestedPermission.granted) return true

            if (requestedPermission.canAskAgain === false) {
                openPermissionSettingsModal()
                return false
            }

            toast.show({ message: t('commonall_no_permission_toast') })
            return false
        } catch (error) {
            console.error('保存相册权限请求失败:', error)
            toast.show({ message: t('commonall_error_toast') })
            return false
        }
    }

    const checkHandle = async () => {
        const hasPermission = await ensureSavePhotoPermission()
        if (!hasPermission) return
        await onSaveImageAsync()
    }

    const handleCopyLink = () => {
        if (!url) return
        const shareText =
            i18n?.language === 'zh' || i18n?.language === 'zh_TW'
                ? '市场机会不等人，下一张战绩单属于你 🚀'
                : 'No waiting in markets - the next trade is yours 🚀'
        useCopyToClipboard(`${shareText}\n${url}`).then(() => {
            toast.show({ message: t('commonall_toast_text_copied'), type: 'success' })
        })
    }

    const handleNavigate = async (to) => {
        const shareText =
            i18n?.language === 'zh' || i18n?.language === 'zh_TW'
                ? '市场机会不等人，下一张战绩单属于你 🚀'
                : 'No waiting in markets - the next trade is yours 🚀'
        try {
            switch (to) {
                case 'X':
                    await Linking.openURL(
                        `https://x.com/intent/post?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(url)}`,
                    )
                    break
                case 'Telegram':
                    await Linking.openURL(
                        `https://t.me/share/url?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(url)}`,
                    )
                    break
                default:
                    break
            }
        } catch (error) {
            console.error('跳转失败:', error)
        }
    }

    const getValueClass = (value) => {
        return Number(value) < 0
            ? 'text-[--color-text-down]'
            : Number(value) > 0
              ? 'text-[--color-text-up]'
              : 'text-[--color-text-weak]'
    }

    const renderProfitSection = () => {
        return (
            <>
                {(selectValue === 'profit' || selectValue === 'profitAndRate') && (
                    <View>
                        <AppText
                            className="text-[12px] text-[--color-text-subtle]"
                            fontFamily="regular"
                        >
                            {selectValue === 'profit'
                                ? t('stonks_share_modal_pnl')
                                : t('share_pnl_and_rate')}
                        </AppText>
                        <AppText
                            className={`text-[20px] font-[600] ${getValueClass(currentPosition?.pnlAmt)}`}
                            fontFamily="semibold"
                            useFontForAllLanguages
                        >
                            {Number(currentPosition?.pnlAmt) > 0
                                ? `+${formatNumberWithCommasFixed2(Math.abs(currentPosition?.pnlAmt), '0.00', 2)} `
                                : Number(currentPosition?.pnlAmt) < 0
                                  ? `-${formatNumberWithCommasFixed2(Math.abs(currentPosition?.pnlAmt), '0.00', 2)} `
                                  : `${formatNumberWithCommasFixed2(0, '0.00', 2)} `}
                            <AppText
                                className={`text-[14px] ml-[4px] ${getValueClass(currentPosition?.pnlAmt)}`}
                                fontFamily="regular"
                                useFontForAllLanguages
                            >
                                USDT
                            </AppText>
                        </AppText>
                    </View>
                )}
                {(selectValue === 'profitRate' || selectValue === 'profitAndRate') && (
                    <View>
                        <AppText
                            className="text-[12px] text-[--color-text-subtle]"
                            fontFamily="regular"
                        >
                            {selectValue === 'profitRate' && t('stonks_share_modal_rate')}
                        </AppText>
                        <AppText
                            className={`${
                                selectValue !== 'profitAndRate' ? 'text-[20px]' : 'text-[16px]'
                            } font-[600] ${getValueClass(currentPosition?.pnlRatio)}`}
                            fontFamily="semibold"
                            useFontForAllLanguages
                        >
                            {Number(currentPosition?.pnlRatio) > 0
                                ? `+${formatNumberWithCommasFixed2(Math.abs(currentPosition?.pnlRatio), '0.00')}%`
                                : Number(currentPosition?.pnlRatio) < 0
                                  ? `-${formatNumberWithCommasFixed2(Math.abs(currentPosition?.pnlRatio))}%`
                                  : `${formatNumberWithCommasFixed2(currentPosition?.pnlRatio, '0.00')}%`}
                        </AppText>
                    </View>
                )}
            </>
        )
    }

    const renderPriceSection = () => {
        const isFutures = currentPosition?.type === 'futures'
        return (
            <View className="flex flex-col gap-[12px]">
                <View className="flex flex-col gap-[4px]">
                    <AppText
                        className="text-[12px] text-[--color-text-subtle]"
                        fontFamily="regular"
                    >
                        {isFutures ? t('stonks_opening_prices') : t('stonks_cost_price')}
                    </AppText>
                    <AppText
                        className="text-[14px] font-[500] text-[#fff]"
                        fontFamily="medium"
                        useFontForAllLanguages
                    >
                        ${formatNumberWithCommasFixed2(currentPosition?.openPrice, '0.00')}
                    </AppText>
                </View>
                <View className="flex flex-col gap-[4px]">
                    <AppText
                        className="text-[12px] text-[--color-text-subtle]"
                        fontFamily="regular"
                    >
                        {t('stonks_latest_price')}
                    </AppText>
                    <AppText
                        className="text-[14px] font-[500] text-[#fff]"
                        fontFamily="medium"
                        useFontForAllLanguages
                    >
                        ${formatNumberWithCommasFixed2(currentPosition?.latestPrice, '0.00')}
                    </AppText>
                </View>
            </View>
        )
    }

    const renderSubtitle = () => {
        if (currentPosition?.type === 'futures') {
            return (
                <View className="flex-row items-center">
                    <AppText
                        className={`text-[12px] font-[500] ${currentPosition.longFlag === 1 ? 'text-[--color-text-up]' : 'text-[--color-text-down]'}`}
                        fontFamily="medium"
                    >
                        {currentPosition.longFlag === 1
                            ? t('stonks_open_long')
                            : t('stonks_open_short')}
                    </AppText>
                    <AppText
                        className="text-[12px] font-[500] text-[--color-text-subtle]"
                        fontFamily="medium"
                    >
                        {' '}
                        | {currentPosition.leverage}x
                    </AppText>
                </View>
            )
        }
        return (
            <AppText
                className="text-[12px] font-[500] text-[--color-text-subtle]"
                fontFamily="medium"
            >
                {t('dela_spot')}
            </AppText>
        )
    }

    useImperativeHandle(ref, () => ({
        open: (data) => {
            setCurrentPosition(normalizeData(data))
            setSelectValue('profit')
            setCurrentIndex(0)
            getUsTradeCode()
            setIsOpen(true)
            setTimeout(() => {
                pagerRef.current?.setPageWithoutAnimation?.(0)
            }, 100)
        },
        close: () => closeShareSheet(),
    }))

    const onPageSelected = (event) => {
        const index = event?.nativeEvent?.position ?? 0
        setCurrentIndex(index)
    }

    const handleDotPress = (index) => {
        const now = Date.now()
        if (now - lastDotPressTimeRef.current < 500 || index === currentIndex) return
        lastDotPressTimeRef.current = now

        setCurrentIndex(index)
        if (pagerRef.current) {
            if (
                Platform.OS === 'ios' &&
                typeof pagerRef.current.setPageWithoutAnimation === 'function'
            ) {
                pagerRef.current.setPageWithoutAnimation(index)
            } else if (typeof pagerRef.current.setPage === 'function') {
                pagerRef.current.setPage(index)
            } else if (typeof pagerRef.current.setPageWithoutAnimation === 'function') {
                pagerRef.current.setPageWithoutAnimation(index)
            }
        }
    }

    const renderH5InfoContent = (bgImage, index) => {
        const isFutures = currentPosition?.type === 'futures'
        return (
            <ViewShot
                key={index}
                ref={(node) => {
                    imageRefList.current[index] = node
                    if (index === currentIndex) imageRef.current = node
                }}
                style={{
                    width: cardWidth,
                    height: SHARE_PAGER_HEIGHT,
                    backgroundColor: '#000000',
                }}
                options={{ format: 'png', quality: 0.95 }}
                collapsable={false}
            >
                <View
                    collapsable={false}
                    className="relative bg-black"
                    style={{ width: cardWidth, height: SHARE_PAGER_HEIGHT, overflow: 'hidden' }}
                >
                    <Image source={bgImage} style={styles.bgImage} contentFit="contain" />
                    <View className="relative flex-1 px-4 pb-4">
                        <HStack className="justify-between items-center mt-[12px]">
                            <View className="flex justify-start items-center">
                                <Image source={logo} style={styles.logo} contentFit="contain" />
                            </View>
                        </HStack>

                        <View className="mt-[40px] flex-1 justify-between">
                            <View className="flex flex-col gap-[24px]">
                                <View className="flex flex-col gap-[4px]">
                                    <AppText
                                        className="text-[16px] font-[600] text-white"
                                        fontFamily="semibold"
                                        useFontForAllLanguages
                                    >
                                        {currentPosition?.coType == 1
                                            ? currentPosition?.tokenName + 'USDT'
                                            : currentPosition?.tokenName}
                                        {isFutures
                                            ? ` ${t('trade_pricelist_subtab_perpetual')}`
                                            : ''}
                                    </AppText>
                                    {renderSubtitle()}
                                </View>

                                <View>{renderProfitSection()}</View>

                                {renderPriceSection()}
                            </View>

                            <View className="flex flex-col gap-[18px]">
                                <View
                                    style={{
                                        height: 0.5,
                                        backgroundColor: 'rgba(255, 255, 255, 0.12)',
                                    }}
                                />
                                <View className="flex-row justify-between items-center">
                                    <View className="flex-col gap-[4px] flex-1">
                                        {i18n.language === 'zh' ? (
                                            <>
                                                <AppText
                                                    className="text-[12px] leading-normal text-[--color-text-subtle]"
                                                    fontFamily="regular"
                                                >
                                                    扫码加入MSX
                                                </AppText>
                                                <AppText
                                                    className="font-[500] leading-normal text-[14px] text-[#fff]"
                                                    fontFamily="medium"
                                                >
                                                    让优质资产自由流通
                                                </AppText>
                                            </>
                                        ) : (
                                            <AppText
                                                className="text-[12px] leading-normal text-white font-[400]"
                                                fontFamily="regular"
                                            >
                                                Real Value On-Chain from{'\n'}
                                                Wall Street to Your Wallet
                                            </AppText>
                                        )}
                                    </View>

                                    {!!(url || process.env.EXPO_PUBLIC_VITE_API_PATH) && (
                                        <View className="rounded-md bg-white p-[4px] ml-4">
                                            <QRCode
                                                value={url || process.env.EXPO_PUBLIC_VITE_API_PATH}
                                                size={56}
                                                level="M"
                                            />
                                        </View>
                                    )}
                                </View>
                            </View>
                        </View>
                    </View>
                </View>
            </ViewShot>
        )
    }

    return (
        <>
            <Actionsheet isOpen={isOpen} onClose={closeShareSheet}>
                <ActionsheetBackdrop className="bg-black/60" />
                <ActionsheetContent className="rounded-t-[28px] border-0 bg-[--color-background-window] px-0">
                    <ActionsheetDragIndicatorWrapper className="pt-2">
                        <ActionsheetDragIndicator className="mb-4 h-1 w-12 rounded-full bg-[--color-icon-weak]" />
                    </ActionsheetDragIndicatorWrapper>

                    <View className="px-5 pt-1" style={{ maxHeight: 700 }}>
                        <View style={{ paddingBottom: 16 }}>
                            <AppText
                                className="text-[16px] text-center font-[600] text-[--color-text]"
                                fontFamily="semibold"
                            >
                                {t('stonks_share_modal_header')}
                            </AppText>
                        </View>
                        <View style={{ flex: 1 }}>
                            <View
                                style={{ borderRadius: proportionalScale(12), overflow: 'hidden' }}
                            >
                                <PagerView
                                    ref={pagerRef}
                                    initialPage={0}
                                    style={{
                                        width: cardWidth,
                                        height: SHARE_PAGER_HEIGHT,
                                        backgroundColor: 'black',
                                    }}
                                    scrollEnabled={true}
                                    onPageSelected={onPageSelected}
                                >
                                    {imgList.map((item, index) => (
                                        <View key={index} collapsable={false}>
                                            {renderH5InfoContent(item, index)}
                                        </View>
                                    ))}
                                </PagerView>
                            </View>
                            <HStack className="items-center justify-center mt-2 py-[4px] gap-[12px]">
                                {imgList.map((_, index) => (
                                    <Pressable
                                        key={index}
                                        hitSlop={8}
                                        className="items-center justify-center py-[5px]"
                                        onPress={() => handleDotPress(index)}
                                    >
                                        <View
                                            className={`h-[6px] w-[6px] rounded-full ${
                                                currentIndex === index
                                                    ? 'bg-[--color-text]'
                                                    : 'bg-[--color-text-disabled]'
                                            }`}
                                        />
                                    </Pressable>
                                ))}
                            </HStack>

                            <View className="mt-3 flex-col gap-[32px]">
                                <VStack className="flex-col gap-[12px]">
                                    <AppText
                                        className="text-[--color-text-subtle] text-[14px] leading-normal"
                                        fontFamily="regular"
                                    >
                                        {t('share_select_info')}
                                    </AppText>
                                    <HStack className="flex-wrap gap-[20px]">
                                        {items.map((item) => (
                                            <Pressable
                                                key={item.value}
                                                className="flex-row items-center"
                                                onPress={() => setSelectValue(item.value)}
                                            >
                                                <View
                                                    className={`mr-[6px] h-[14px] w-[14px] items-center justify-center rounded-full border ${
                                                        selectValue === item.value
                                                            ? 'border-[--color-text] border-[4px]'
                                                            : 'border-[--color-text-subtle]'
                                                    }`}
                                                />
                                                <AppText
                                                    className={`text-[14px] ${selectValue === item.value ? 'text-[--color-text]' : 'text-[--color-text-weak]'}`}
                                                    fontFamily="regular"
                                                >
                                                    {item.label}
                                                </AppText>
                                            </Pressable>
                                        ))}
                                    </HStack>
                                </VStack>

                                <HStack className="items-start justify-between px-[10px] gap-[16px]">
                                    <View className="flex flex-col gap-[4px] items-center">
                                        <Pressable
                                            className={`flex items-center justify-center w-[44px] h-[44px] rounded-full cursor-pointer ${theme === 'light' ? 'bg-[#55B813]' : 'bg-[--color-background-primary100]'}`}
                                            onPress={() => checkHandle()}
                                        >
                                            <ShareSaveIcon
                                                className="text-white"
                                                size={scale(24)}
                                            />
                                        </Pressable>
                                        <AppText
                                            className="text-[--color-text] text-[14px] text-nowrap"
                                            fontFamily="regular"
                                        >
                                            {t('swaptrade_share_text_save_image')}
                                        </AppText>
                                    </View>

                                    <View className="flex flex-col gap-[4px] items-center">
                                        <Pressable
                                            className={`flex items-center justify-center w-[44px] h-[44px] rounded-full ${theme === 'light' ? 'bg-[--color-text]' : 'bg-[--color-background-primary100]'}`}
                                            onPress={() => handleNavigate('X')}
                                        >
                                            <XIcon size={20} />
                                        </Pressable>
                                        <AppText
                                            className="text-[--color-text] text-[14px] text-nowrap"
                                            fontFamily="regular"
                                            useFontForAllLanguages
                                        >
                                            X
                                        </AppText>
                                    </View>
                                    <View className="flex flex-col gap-[4px] items-center">
                                        <Pressable
                                            className={`flex items-center justify-center w-[44px] h-[44px] rounded-full ${theme === 'light' ? 'bg-[#51aae4]' : 'bg-[--color-background-primary100]'}`}
                                            onPress={() => handleNavigate('Telegram')}
                                        >
                                            <TgIcon size={22} />
                                        </Pressable>
                                        <AppText
                                            className="text-[--color-text] text-[14px] text-nowrap"
                                            fontFamily="regular"
                                            useFontForAllLanguages
                                        >
                                            Telegram
                                        </AppText>
                                    </View>
                                    <View className="flex flex-col gap-[4px] items-center">
                                        <Pressable
                                            className={`flex items-center justify-center w-[44px] h-[44px] rounded-full ${theme === 'light' ? 'bg-[--color-text]' : 'bg-[--color-background-primary100]'}`}
                                            onPress={handleCopyLink}
                                        >
                                            <Icon
                                                className="text-white"
                                                size={scale(24)}
                                                icon="&#xe64d;"
                                            />
                                        </Pressable>
                                        <AppText
                                            className="text-[--color-text] text-[14px] text-nowrap"
                                            fontFamily="regular"
                                        >
                                            {t('colisting_share_btn_copy_link')}
                                        </AppText>
                                    </View>
                                </HStack>
                            </View>
                        </View>
                    </View>
                </ActionsheetContent>
            </Actionsheet>

            <Modal
                isOpen={showPermissionModal}
                onClose={() => setShowPermissionModal(false)}
                size="md"
            >
                <ModalBackdrop className="bg-[#222]" />
                <ModalContent className="bg-[--bg-color] p-6 border-0" style={{ zIndex: 1 }}>
                    <ModalHeader>
                        <Heading size="md" className="text-[--color-text]">
                            {t('no_permission')}
                        </Heading>
                    </ModalHeader>
                    <ModalBody>
                        <AppText className="text-[--color-text]" fontFamily="regular">
                            {t('common_permission_photograph')}
                        </AppText>
                    </ModalBody>
                    <ModalFooter>
                        <Button
                            // variant="outline"
                            action="secondary"
                            onPress={() => setShowPermissionModal(false)}
                        >
                            <ButtonText className="text-[--color-text]">
                                {t('colisting_general_btn_cancel')}
                            </ButtonText>
                        </Button>
                        <Button
                            onPress={() => {
                                setShowPermissionModal(false)
                                Linking.openSettings()
                            }}
                        >
                            <ButtonText className="text-[--color-text]">
                                {t('trade_banner_btn_go_to_settings')}
                            </ButtonText>
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>
        </>
    )
}

const styles = {
    logo: {
        width: scale(130),
        height: verticalScale(26),
    },
    bgImage: {
        position: 'absolute',
        width: '100%',
        height: '100%',
    },
}

export default forwardRef(ShareModal)
