import React, { useRef, forwardRef, useImperativeHandle, useState, useEffect } from 'react'
import { View, Pressable, Dimensions, Platform } from 'react-native'
import BottomCard from '@/components/BottomCard'
import SettingRow from '@/components/SettingRow'
import Icon from '@/components/Icon'
import ViewShot from 'react-native-view-shot'
import { useTranslation } from 'react-i18next'
import { HStack, VStack } from '@/components/ui'
import { Image } from 'expo-image'
import logo from '@/assets/images/logo-dark.png'
import bgPicOne from '@/assets/images/share/bgPicOne.jpg'
import bgPicTwo from '@/assets/images/share/bgPicTwo.jpg'
import bgPicThird from '@/assets/images/share/bgPicThird.jpg'
import QRCode from 'react-native-qrcode-svg'
import * as MediaLibrary from 'expo-media-library'
import * as Linking from 'expo-linking'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import { useToast } from '@/hooks/useToast.jsx'
import { addressAbbreviationOther, truncateDecimals } from '@/utils/utils.js'
import { scale, verticalScale } from '@/utils/size-matters'
import { useSelector } from 'react-redux'
import { truncateDecimalTrimZero } from '@/utils/utils'
import PagerView from 'react-native-pager-view'
import AppText from '@/components/AppText'

const imgList = [bgPicOne, bgPicTwo, bgPicThird]

const ShareModal = ({}, ref) => {
    const [currentPosition, setCurrentPosition] = useState({})
    const [url, setUrl] = useState('')
    const [selectValue, setSelectValue] = useState('profit')
    const [currentIndex, setCurrentIndex] = useState(0)
    const [pagerHeight, setPagerHeight] = useState(() => verticalScale(420))
    const toast = useToast()
    const bottomSheetRef = useRef(null)
    const imageRefList = useRef({})
    const pagerRef = useRef(null)
    const sharePageHeightsRef = useRef({})
    const lastDotPressTimeRef = useRef(0)
    const { t, i18n } = useTranslation()
    const tokenAddress = useSelector((state) => state?.auth?.tokenAddress)
    const cardWidth = Dimensions.get('window').width - scale(24)
    const items = [
        { label: t('stonks_unrealized_pnl'), value: 'profit' },
        { label: t('stonks_return_rate'), value: 'profitRate' },
        {
            label: t('share_pnl_and_rate'),
            value: 'profitAndRate',
        },
    ]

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
            const localUri = await imageRefList.current?.[currentIndex]?.capture?.()
            if (!localUri) {
                toast.show({ message: t('commonall_error_toast') })
                return
            }
            const assetUri = localUri.startsWith('file://') ? localUri : `file://${localUri}`
            await MediaLibrary.saveToLibraryAsync(assetUri)
            if (localUri) {
                toast.show({ message: t('picture_saved__album'), type: 'success' })
            }
        } catch (e) {
            console.error('保存分享错误', e)
            toast.show({ message: t('commonall_error_toast') })
        }
    }

    const checkHandle = async () => {
        const currentStatus = await MediaLibrary.requestPermissionsAsync(true)
        if (currentStatus?.granted) {
            await onSaveImageAsync()
            return
        }
        toast.show({ message: t('commonall_no_permission_toast') })
    }

    const handleCopyLink = () => {
        if (!url) return
        useCopyToClipboard(url).then(() => {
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
                                ? t('stonks_unrealized_pnl')
                                : t('share_pnl_and_rate')}
                        </AppText>
                        <AppText
                            className={`text-[24px] font-[600] ${getValueClass(
                                currentPosition?.pnlAmt,
                            )}`}
                            fontFamily="semibold"
                        >
                            {Number(currentPosition?.pnlAmt) > 0
                                ? `+$${truncateDecimals(Math.abs(currentPosition?.pnlAmt), 2)}`
                                : Number(currentPosition?.pnlAmt) < 0
                                  ? `-$${truncateDecimals(Math.abs(currentPosition?.pnlAmt), 2)}`
                                  : '$0'}
                        </AppText>
                    </View>
                )}
                {(selectValue === 'profitRate' || selectValue === 'profitAndRate') && (
                    <View>
                        <AppText
                            className="text-[12px] text-[--color-text-subtle]"
                            fontFamily="regular"
                        >
                            {selectValue === 'profitRate' && t('stonks_return_rate')}
                        </AppText>
                        <AppText
                            className={`${
                                selectValue !== 'profitAndRate' ? 'text-[24px]' : 'text-[16px]'
                            } font-[600] ${getValueClass(currentPosition?.pnlRatio)}`}
                            fontFamily="semibold"
                        >
                            {Number(currentPosition?.pnlRatio) > 0
                                ? `+${currentPosition?.pnlRatio}%`
                                : Number(currentPosition?.pnlRatio) < 0
                                  ? `-${Math.abs(currentPosition?.pnlRatio)}%`
                                  : `${currentPosition?.pnlRatio || 0}%`}
                        </AppText>
                    </View>
                )}
            </>
        )
    }

    const renderPriceSection = () => {
        return (
            <View className="flex flex-col gap-[12px]">
                <View className="flex flex-col gap-[4px]">
                    <AppText
                        className="text-[12px] text-[--color-text-subtle]"
                        fontFamily="regular"
                    >
                        {t('stonks_cost_price')}
                    </AppText>
                    <AppText
                        className="text-[14px] font-[500] text-[#fff]"
                        fontFamily="medium"
                    >
                        ${currentPosition?.costPrice ?? '--'}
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
                    >
                        $
                        {truncateDecimalTrimZero(
                            currentPosition?.price,
                            currentPosition?.pricePrecision || 2,
                        )}
                    </AppText>
                </View>
            </View>
        )
    }

    useEffect(() => {
        sharePageHeightsRef.current = {}
    }, [selectValue])

    useImperativeHandle(ref, () => ({
        open: (data) => {
            setCurrentPosition(data)
            setSelectValue('profit')
            setCurrentIndex(0)
            sharePageHeightsRef.current = {}
            setPagerHeight(verticalScale(420))
            getUsTradeCode()
            setTimeout(() => {
                bottomSheetRef.current?.open()
                setTimeout(() => {
                    pagerRef.current?.setPageWithoutAnimation?.(0)
                }, 10)
            }, 100)
        },
    }))

    const onPageSelected = (event) => {
        const index = event?.nativeEvent?.position ?? 0
        setCurrentIndex(index)
    }

    const handleDotPress = (index) => {
        const now = Date.now()
        if (now - lastDotPressTimeRef.current < 500 || index === currentIndex) {
            return
        }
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
        return (
            <ViewShot
                key={index}
                ref={(el) => {
                    if (el) imageRefList.current[index] = el
                }}
                options={{ format: 'jpg', quality: 0.95 }}
            >
                <View
                    className="relative rounded-[12px] bg-black pb-4"
                    style={{ width: cardWidth, overflow: 'hidden' }}
                    onLayout={(e) => {
                        if (Platform.OS === 'ios') return
                        const h = Math.ceil(e.nativeEvent.layout.height)
                        if (h <= 0) return
                        sharePageHeightsRef.current[index] = h
                        const maxH = Math.max(
                            ...Object.values(sharePageHeightsRef.current),
                            verticalScale(200),
                        )
                        setPagerHeight((prev) => (maxH > prev ? maxH : prev))
                    }}
                >
                    <Image source={bgImage} style={styles.bgImage} contentFit="cover" />
                    <View className="relative px-4">
                        <HStack className="justify-between items-center mt-[12px]">
                            {/* <View className="flex justify-start items-center">
                                <Image source={logo} style={styles.logo} contentFit="contain" />
                            </View> */}
                            <AppText
                                className="text-[12px] font-[500] text-[--color-text-subtle]"
                                fontFamily="medium"
                            >
                                {tokenAddress
                                    ? addressAbbreviationOther(tokenAddress, 6, 4)
                                    : ''}
                            </AppText>
                        </HStack>

                        <View className="mt-[58px] flex flex-col gap-[24px]">
                            <View className="flex flex-col gap-[4px]">
                                <AppText
                                    className="text-[16px] font-[600] text-white"
                                    fontFamily="semibold"
                                >
                                    {currentPosition?.tokenKey}
                                </AppText>
                                <AppText
                                    className="text-[12px] font-[500] text-[--color-text-subtle]"
                                    fontFamily="medium"
                                >
                                    {t('dela_spot')}
                                </AppText>
                            </View>

                            <View>{renderProfitSection()}</View>

                            {renderPriceSection()}

                            <View className="flex-row justify-between">
                                <View className="flex-col self-end gap-[4px] flex-1">
                                    <AppText
                                        className="text-[12px] text-[--color-text-subtle]"
                                        fontFamily="regular"
                                    >
                                        {t('share_join_text')}
                                    </AppText>
                                    <AppText
                                        className="font-[500] text-[#fff]"
                                        fontFamily="medium"
                                    >
                                        {t('share_enter_text')}
                                    </AppText>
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
            </ViewShot>
        )
    }

    return (
        <BottomCard
            ref={bottomSheetRef}
            snapPoints={[Platform.OS === 'ios' ? '85%' : '85%']}
            scrollEnabled={false}
            enableContentPanningGesture={false}
            enableDynamicSizing={false}
        >
            <View className="px-3 pb-4 border-b border-[--color-background-primary100]">
                <SettingRow
                    leftContent={{
                        value: t('swaptrade_share_header_share'),
                        size: 'lg',
                        weight: 'bold',
                    }}
                    rightContent={{
                        icon: (
                            <Pressable onPress={() => bottomSheetRef.current?.close()}>
                                <Icon size={scale(22)} color="--color-text" icon="&#xe63e;" />
                            </Pressable>
                        ),
                    }}
                />
            </View>
            <View className="px-3 pt-4">
                <PagerView
                    ref={pagerRef}
                    initialPage={0}
                    style={{
                        width: cardWidth,
                        height: Platform.OS === 'ios' ? verticalScale(450) : pagerHeight,
                    }}
                    scrollEnabled={Platform.OS !== 'ios'}
                    onPageSelected={onPageSelected}
                >
                    {imgList.map((item, index) => (
                        <View key={index} style={{ width: cardWidth, alignSelf: 'flex-start' }}>
                            {renderH5InfoContent(item, index)}
                        </View>
                    ))}
                </PagerView>

                <HStack className="items-center justify-center gap-[8px]">
                    {imgList.map((_, index) => (
                        <Pressable
                            key={index}
                            hitSlop={8}
                            className="h-[16px] items-center justify-center"
                            onPress={() => handleDotPress(index)}
                        >
                            <View
                                className={`h-[3px] w-[12px] rounded-[2px] ${
                                    currentIndex === index
                                        ? 'bg-[--color-text]'
                                        : 'bg-[--color-text-disabled]'
                                }`}
                            />
                        </Pressable>
                    ))}
                </HStack>

                <View className="mt-5 flex-col gap-[24px]">
                    <VStack className="gap-[8px]">
                        <AppText
                            className="text-[--color-text-subtle]"
                            fontFamily="regular"
                        >
                            {t('share_select_info')}
                        </AppText>
                        <HStack className="flex-wrap gap-[16px]">
                            {items.map((item) => (
                                <Pressable
                                    key={item.value}
                                    className="flex-row items-center"
                                    onPress={() => setSelectValue(item.value)}
                                >
                                    <View
                                        className={`mr-[6px] h-[14px] w-[14px] items-center justify-center rounded-full border ${
                                            selectValue === item.value
                                                ? 'border-[--color-text]'
                                                : 'border-[--color-text-subtle]'
                                        }`}
                                    >
                                        {selectValue === item.value && (
                                            <View className="h-[8px] w-[8px] rounded-full bg-[--color-text]" />
                                        )}
                                    </View>
                                    <AppText
                                        className="text-[14px] text-[--color-text-subtle]"
                                        fontFamily="regular"
                                    >
                                        {item.label}
                                    </AppText>
                                </Pressable>
                            ))}
                        </HStack>
                    </VStack>

                    <HStack className="items-start gap-[16px] pb-[28px]">
                        <View className="flex flex-col gap-[4px] items-center">
                            <Pressable
                                className="flex items-center justify-center w-[44px] h-[44px] border rounded-full cursor-pointer"
                                onPress={() => checkHandle()}
                            >
                                <Icon
                                    className="text-[--color-text]"
                                    size={scale(24)}
                                    icon="&#xe64e;"
                                />
                            </Pressable>
                            <AppText
                                className="text-[--color-text-subtle] text-[12px] text-nowrap"
                                fontFamily="regular"
                            >
                                {t('swaptrade_share_text_save_image')}
                            </AppText>
                        </View>
                        <View className="flex flex-col gap-[4px] items-center">
                            <Pressable
                                className="flex items-center justify-center w-[44px] h-[44px] border rounded-full"
                                onPress={handleCopyLink}
                            >
                                <Icon
                                    className="text-[--color-text]"
                                    size={scale(24)}
                                    icon="&#xe64d;"
                                />
                            </Pressable>
                            <AppText
                                className="text-[--color-text-subtle] text-[12px] text-nowrap"
                                fontFamily="regular"
                            >
                                {t('commonall_enterfield_btn_copy_link')}
                            </AppText>
                        </View>
                        <View className="flex flex-col gap-[4px] items-center">
                            <Pressable
                                className="flex items-center justify-center w-[44px] h-[44px] rounded-full bg-[--color-text]"
                                onPress={() => handleNavigate('X')}
                            >
                                <Icon
                                    className="text-[--bg-color]"
                                    size={scale(24)}
                                    icon="&#xe64f;"
                                />
                            </Pressable>
                            <AppText
                                className="text-[--color-text-subtle] text-[12px] text-nowrap"
                                fontFamily="regular"
                            >
                                X
                            </AppText>
                        </View>
                        <View className="flex flex-col gap-[4px] items-center">
                            <Pressable
                                className="flex items-center justify-center w-[44px] h-[44px] rounded-full bg-[#51aae4]"
                                onPress={() => handleNavigate('Telegram')}
                            >
                                <Icon
                                    className="text-[--bg-color]"
                                    size={scale(20)}
                                    icon="&#xe650;"
                                />
                            </Pressable>
                            <AppText
                                className="text-[--color-text-subtle] text-[12px] text-nowrap"
                                fontFamily="regular"
                            >
                                Telegram
                            </AppText>
                        </View>
                    </HStack>
                </View>
            </View>
        </BottomCard>
    )
}

const styles = {
    logo: {
        width: scale(80),
        height: verticalScale(20),
    },
    bgImage: {
        position: 'absolute',
        width: '100%',
        height: '100%',
    },
}

export default forwardRef(ShareModal)
