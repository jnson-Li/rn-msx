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
import { getInviteCode } from '@/api/invite.js'
import * as MediaLibrary from 'expo-media-library'
import * as Linking from 'expo-linking'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import { useToast } from '@/hooks/useToast.jsx'
import { addressAbbreviationOther, truncateDecimals } from '@/utils/utils.js'
import { isEmpty } from '@/views/contract/utils/index.js'
import BigNumber from 'bignumber.js'
import { scale, verticalScale } from '@/utils/size-matters'
import { pubSub } from '@/views/contract/utils/pubsub'
import { useSelector } from 'react-redux'
import { truncateDecimalTrimZero } from '@/utils/utils'
import PagerView from 'react-native-pager-view'
import AppText from '@/components/AppText'

const imgList = [bgPicOne, bgPicTwo, bgPicThird]

const ContractShareDialog = ({}, ref) => {
    const [currentPosition, setCurrentPosition] = useState({
        pnl: 0,
        rateReturn: 0,
        markPrice: 0,
    })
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
        // try {
        //     const usTradeCode = await getInviteCode()
        //     if (usTradeCode?.extra?.code == 0 && usTradeCode?.data) {
        //         const currentUrl = `${process.env.EXPO_PUBLIC_VITE_API_PATH}?code=${usTradeCode.data}`
        //         console.log('currentUrl', currentUrl)
        //         setUrl(currentUrl)
        //         return
        //     }
        //     setUrl(process.env.EXPO_PUBLIC_VITE_API_PATH || '')
        // } catch (error) {
        //     setUrl(process.env.EXPO_PUBLIC_VITE_API_PATH || '')
        // }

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
                toast.show({
                    message: t('commonall_error_toast'),
                    // type: 'error',
                    // duration: 2000,
                    // position: 'top',
                    // offset: -80,
                })
                return
            }
            const assetUri = localUri.startsWith('file://') ? localUri : `file://${localUri}`
            await MediaLibrary.saveToLibraryAsync(assetUri)
            if (localUri) {
                toast.show({
                    message: t('picture_saved__album'),
                    type: 'success',
                    // duration: 2000,
                    // position: 'top',
                    // offset: -80,
                })
            }
        } catch (e) {
            console.error('保存分享错误', e)
            toast.show({
                message: t('commonall_error_toast'),
                // type: 'error',
                // duration: 2000,
                // position: 'top',
                // offset: -80,
            })
        }
    }

    const checkHandle = async () => {
        const currentStatus = await MediaLibrary.requestPermissionsAsync(true)

        if (currentStatus?.granted) {
            await onSaveImageAsync()
            return
        }

        toast.show({
            message: t('no_permission_yet'),
            // type: 'error',
            // duration: 2000,
            // position: 'top',
            // offset: -80,
        })
    }

    const handleCopyLink = () => {
        if (!url) return

        useCopyToClipboard(url).then(() => {
            toast.show({
                message: t('commonall_toast_text_copied'),
                type: 'success',
                // duration: 2000,
                // position: 'top',
                // offset: -80,
            })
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

    const getUSContactPnl = (shareInfo) => {
        if (
            isEmpty(shareInfo.realPnl, true) ||
            isEmpty(shareInfo.sellVolTotal, true) ||
            isEmpty(shareInfo.avgPrice, true) ||
            isEmpty(shareInfo.initMargin, true)
        )
            return '--'
        const realPnl = new BigNumber(shareInfo.realPnl)
        const sellVolTotal = new BigNumber(shareInfo.sellVolTotal)
        const avgPrice = new BigNumber(shareInfo.avgPrice)
        const initMargin = new BigNumber(shareInfo.initMargin)
        if (realPnl.isNaN() || sellVolTotal.isNaN() || avgPrice.isNaN() || initMargin.isNaN())
            return '--'
        const margin = sellVolTotal.multipliedBy(avgPrice).multipliedBy(initMargin)
        if (margin.isZero()) return '--'
        const pnlRatio = realPnl.dividedBy(margin).multipliedBy(100)
        return truncateDecimals(pnlRatio, 2)
    }

    const getCurrentShareType = () => {
        if (!currentPosition) return 'StonksTokenTable'
        if (!isEmpty(currentPosition.pnlAmt, true) || !isEmpty(currentPosition.pnlRatio, true)) {
            return 'USTrade'
        }
        if (currentPosition.entrance === 'holdingHistory') return 'StonksPositionHistory'
        return 'StonksTokenTable'
    }

    const getValueClass = (value) => {
        return Number(value) < 0
            ? 'text-[--color-text-down]'
            : Number(value) > 0
              ? 'text-[--color-text-up]'
              : 'text-[--color-text-weak]'
    }

    const renderProfitSection = () => {
        const type = getCurrentShareType()
        if (type === 'USTrade') {
            return (
                <>
                    {(selectValue === 'profit' || selectValue === 'profitAndRate') && (
                        <View>
                            <AppText
                                fontFamily="medium"
                                className="text-[12px] text-[--color-text-subtle]"
                            >
                                {selectValue === 'profit'
                                    ? t('stonks_unrealized_pnl')
                                    : t('share_pnl_and_rate')}
                            </AppText>
                            <AppText
                                fontFamily="medium"
                                className={`text-[24px] font-[600] ${getValueClass(
                                    currentPosition?.pnlAmt,
                                )}`}
                                useFontForAllLanguages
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
                                fontFamily="medium"
                                className="text-[12px] text-[--color-text-subtle]"
                            >
                                {selectValue === 'profitRate' && t('stonks_return_rate')}
                            </AppText>
                            <AppText
                                fontFamily="medium"
                                className={`${
                                    selectValue !== 'profitAndRate' ? 'text-[24px]' : 'text-[16px]'
                                } font-[600] ${getValueClass(currentPosition?.pnlRatio)}`}
                                useFontForAllLanguages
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

        const isHistory = type === 'StonksPositionHistory'
        const pnlValue = isHistory ? currentPosition?.realPnl : currentPosition?.pnl
        const rateValue = isHistory ? getUSContactPnl(currentPosition) : currentPosition?.rateReturn

        return (
            <View className="flex flex-col">
                <View>
                    <AppText fontFamily="medium" className="text-[12px] text-[--color-text-subtle]">
                        {selectValue === 'profitRate'
                            ? t('stonks_return_rate')
                            : selectValue === 'profit'
                              ? t('stonks_unrealized_pnl')
                              : t('share_pnl_and_rate')}
                    </AppText>
                    {(selectValue === 'profit' || selectValue === 'profitAndRate') && (
                        <AppText
                            fontFamily="medium"
                            className={`text-[24px] font-[600] ${getValueClass(pnlValue)}`}
                            useFontForAllLanguages
                        >
                            {Number(pnlValue) > 0
                                ? `+$${truncateDecimals(Math.abs(pnlValue), 2)}`
                                : Number(pnlValue) < 0
                                  ? `-$${truncateDecimals(Math.abs(pnlValue), 2)}`
                                  : '$0'}
                        </AppText>
                    )}
                    {(selectValue === 'profitRate' || selectValue === 'profitAndRate') && (
                        <AppText
                            fontFamily="medium"
                            className={`${
                                selectValue === 'profitAndRate' ? 'text-[16px]' : 'text-[24px]'
                            } font-[600] ${getValueClass(rateValue)}`}
                            useFontForAllLanguages
                        >
                            {Number(rateValue) > 0
                                ? `+${truncateDecimals(Math.abs(rateValue), 2)}%`
                                : Number(rateValue) < 0
                                  ? `-${truncateDecimals(Math.abs(rateValue), 2)}%`
                                  : '0%'}
                        </AppText>
                    )}
                </View>
            </View>
        )
    }

    const renderPriceSection = () => {
        const type = getCurrentShareType()
        if (type === 'USTrade') {
            return (
                <View className="flex flex-col gap-[12px]">
                    <View className="flex flex-col gap-[4px]">
                        <AppText
                            fontFamily="medium"
                            className="text-[12px] text-[--color-text-subtle]"
                        >
                            {t('stonks_cost_price')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[14px] font-[500] text-[#fff]"
                            useFontForAllLanguages
                        >
                            ${currentPosition?.costPrice}
                        </AppText>
                    </View>
                    <View className="flex flex-col gap-[4px]">
                        <AppText
                            fontFamily="medium"
                            className="text-[12px] text-[--color-text-subtle]"
                        >
                            {t('stonks_latest_price')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[14px] font-[500] text-[#fff]"
                            useFontForAllLanguages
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

        if (type === 'StonksPositionHistory') {
            return (
                <View className="flex flex-col gap-[12px]">
                    <View className="flex flex-col gap-[4px]">
                        <AppText
                            fontFamily="medium"
                            className="text-[12px] text-[--color-text-subtle]"
                        >
                            {t('stonks_opening_prices')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[14px] font-[500] text-[#fff]"
                            useFontForAllLanguages
                        >
                            ${currentPosition?.avgPrice}
                        </AppText>
                    </View>
                    <View className="flex flex-col gap-[4px]">
                        <AppText
                            fontFamily="medium"
                            className="text-[12px] text-[--color-text-subtle]"
                        >
                            {t('stonks_closing_price')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[14px] font-[500] text-[#fff]"
                            useFontForAllLanguages
                        >
                            ${currentPosition?.closePrice}
                        </AppText>
                    </View>
                </View>
            )
        }

        return (
            <View className="flex flex-col gap-[12px]">
                <View className="flex flex-col gap-[4px]">
                    <AppText fontFamily="medium" className="text-[12px] text-[--color-text-subtle]">
                        {t('stonks_opening_prices')}
                    </AppText>
                    <AppText
                        fontFamily="medium"
                        className="text-[14px] font-[500] text-[#fff]"
                        useFontForAllLanguages
                    >
                        ${currentPosition?.avgPrice}
                    </AppText>
                </View>
                <View className="flex flex-col gap-[4px]">
                    <AppText fontFamily="medium" className="text-[12px] text-[--color-text-subtle]">
                        {t('stonks_mark_price')}
                    </AppText>
                    <AppText
                        fontFamily="medium"
                        className="text-[14px] font-[500] text-[#fff]"
                        useFontForAllLanguages
                    >
                        ${currentPosition?.markPrice}
                    </AppText>
                </View>
            </View>
        )
    }

    useEffect(() => {
        sharePageHeightsRef.current = {}
    }, [selectValue])

    useEffect(() => {
        const unsubscribe = pubSub.subscribe('RealTimeData', (realTimeData) => {
            setCurrentPosition((prev) => {
                if (!prev?.symbol || !realTimeData?.mark_prices?.[prev.symbol]) return prev

                const newMarkPrice = Number(realTimeData.mark_prices[prev.symbol])
                if (!Number.isFinite(newMarkPrice)) return prev

                const avgPrice = Number(prev.avgPrice)
                const quantity = Number(prev.nowVolTotal)
                const usedMargin = Number(prev.posMargin)
                const isLong = Number(prev.longFlag) === 1

                // 没有持仓关键数据时只刷新标记价格
                if (![avgPrice, quantity, usedMargin].every(Number.isFinite) || usedMargin <= 0) {
                    return {
                        ...prev,
                        markPrice: newMarkPrice,
                    }
                }

                const priceDiff = isLong ? newMarkPrice - avgPrice : avgPrice - newMarkPrice
                const unrealizedPnL = priceDiff * quantity
                const returnRate = (unrealizedPnL / usedMargin) * 100

                return {
                    ...prev,
                    markPrice: newMarkPrice,
                    pnl: unrealizedPnL,
                    rateReturn: Number(truncateDecimals(returnRate, 2)),
                }
            })
        })

        return () => unsubscribe()
    }, [])

    useImperativeHandle(ref, () => ({
        open: (data) => {
            const { pnl, rateReturn, markPrice } = data
            let currentShareInfo = { pnl, rateReturn, markPrice, ...data }
            if (isEmpty(pnl, true)) {
                currentShareInfo.pnl = data.realPnl
            }
            if (isEmpty(rateReturn, true)) {
                currentShareInfo.rateReturn = getUSContactPnl(data)
            }
            setCurrentPosition(currentShareInfo)
            setSelectValue('profit')
            setCurrentIndex(0)
            sharePageHeightsRef.current = {}
            setPagerHeight(verticalScale(420))
            getUsTradeCode()
            bottomSheetRef.current?.open()
            setTimeout(() => {
                pagerRef.current?.setPageWithoutAnimation?.(0)
            }, 10)
        },
    }))

    const onPageSelected = (event) => {
        const index = event?.nativeEvent?.position ?? 0
        setCurrentIndex(index)
    }

    const handleDotPress = (index) => {
        // 防止快速连续点击导致 iOS 上 PagerView 崩溃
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
        const isUSTrade = getCurrentShareType() === 'USTrade'
        return (
            <ViewShot
                key={index}
                ref={(el) => {
                    if (el) imageRefList.current[index] = el
                }}
                options={{ format: 'jpg', quality: 0.95 }}
            >
                <View
                    className="relative rounded-[12px] bg-black pb-4 "
                    style={{ width: '100%', overflow: 'hidden' }}
                    onLayout={(e) => {
                        // iOS 上保持固定高度，避免频繁更新影响滑动 & 稳定性
                        if (Platform.OS === 'ios') return

                        const h = Math.ceil(e.nativeEvent.layout.height)
                        if (h <= 0) return
                        sharePageHeightsRef.current[index] = h
                        const maxH = Math.max(
                            ...Object.values(sharePageHeightsRef.current),
                            verticalScale(200),
                        )
                        // 只在高度变大时更新，避免频繁 setState 影响滑动手势
                        setPagerHeight((prev) => (maxH > prev ? maxH : prev))
                    }}
                >
                    <Image source={bgImage} style={styles.bgImage} contentFit="cover" />
                    <View className="relative px-4">
                        <HStack className="items-center justify-between">
                            {/* <View className="flex items-center justify-start gap-[8px]">
                                <Image source={logo} style={styles.logo} contentFit="contain" />
                            </View> */}
                            {/* <AppText fontFamily="medium"
                                className="text-[12px] font-[500] text-[--color-text-subtle]"
                                style={{ backgroundColor: 'red' }}
                            >
                                {tokenAddress ? addressAbbreviationOther(tokenAddress, 6, 4) : ''}
                            </AppText> */}
                        </HStack>

                        <View className="mt-[20px] flex flex-col gap-[24px]">
                            <View className="flex flex-col gap-[4px]">
                                <View className="flex-row items-center gap-[4px]">
                                    <AppText
                                        fontFamily="medium"
                                        className="text-[16px] font-[600] text-white"
                                        useFontForAllLanguages
                                    >
                                        {isUSTrade
                                            ? currentPosition?.tokenKey
                                            : `${currentPosition?.symbol}${
                                                  currentPosition?.coType == 1 ? '-USD' : ''
                                              }`}
                                    </AppText>
                                    {!isUSTrade && (
                                        <AppText
                                            fontFamily="medium"
                                            className="text-[16px] font-[600] text-white"
                                        >
                                            {t('commonall_filter_dropdown_perpetual')}
                                        </AppText>
                                    )}
                                </View>
                                {isUSTrade ? (
                                    <AppText
                                        fontFamily="medium"
                                        className="text-[12px] font-[500] text-[--color-text-subtle]"
                                    >
                                        {t('trade_chart_function_filter_options_spot')}
                                    </AppText>
                                ) : (
                                    <HStack className="items-center">
                                        <AppText
                                            fontFamily="medium"
                                            className={`pr-[6px] ${
                                                currentPosition?.longFlag == 1
                                                    ? 'text-[--color-text-up]'
                                                    : 'text-[--color-text-down]'
                                            }`}
                                        >
                                            {currentPosition?.longFlag == 1
                                                ? t('stonks_open_long')
                                                : t('stonks_open_short')}
                                        </AppText>
                                        <AppText
                                            fontFamily="medium"
                                            className="text-[10px] text-[--color-text-subtle]"
                                        >
                                            |
                                        </AppText>
                                        <AppText
                                            fontFamily="medium"
                                            className="pl-[6px] text-[12px] font-[500] text-[--color-text-subtle]"
                                            useFontForAllLanguages
                                        >
                                            {`${currentPosition?.leverage || 0}x`}
                                        </AppText>
                                    </HStack>
                                )}
                            </View>

                            <View>{renderProfitSection()}</View>

                            {renderPriceSection()}

                            <View className="flex-row justify-between">
                                <View
                                    className="flex-col self-end gap-[4px] flex-1"
                                    // style={{ backgroundColor: 'red' }}
                                >
                                    <AppText
                                        fontFamily="medium"
                                        className="text-[12px] text-[--color-text-subtle]"
                                    >
                                        {t('share_join_text')}
                                    </AppText>
                                    <AppText fontFamily="medium" className="font-[500] text-[#fff]">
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
        <BottomCard ref={bottomSheetRef} scrollEnabled={false} enableContentPanningGesture={false}>
            <View className="pb-4 border-b border-[--color-background-primary100]">
                <SettingRow
                    leftContent={{
                        value: t('swaptrade_share_header_share'),
                        size: 'lg',
                        weight: 'bold',
                    }}
                    // rightContent={{
                    //     icon: (
                    //         <Pressable onPress={() => bottomSheetRef.current?.close()}>
                    //             <Icon size={scale(22)} color="--color-text" icon="&#xe63e;" />
                    //         </Pressable>
                    //     ),
                    // }}
                />
            </View>
            <View className="pt-4">
                <PagerView
                    ref={pagerRef}
                    initialPage={0}
                    style={{
                        width: '100%',
                        height: Platform.OS === 'ios' ? verticalScale(320) : pagerHeight,
                        // backgroundColor: 'red',
                    }}
                    scrollEnabled={Platform.OS !== 'ios'}
                    onPageSelected={onPageSelected}
                >
                    {imgList.map((item, index) => (
                        <View key={index} style={{ width: '100%', alignSelf: 'flex-start' }}>
                            {renderH5InfoContent(item, index)}
                        </View>
                    ))}
                </PagerView>

                <HStack className="items-center justify-center gap-[8px]">
                    {imgList.map((_, index) => (
                        <Pressable
                            key={index}
                            hitSlop={8}
                            className="h-[16px]  items-center justify-center"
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
                        <AppText fontFamily="medium" className="text-[--color-text-subtle]">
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
                                        fontFamily="medium"
                                        className="text-[14px] text-[--color-text-subtle]"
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
                                onPress={() => {
                                    onSaveImageAsync()
                                }}
                            >
                                <Icon
                                    className=" text-[--color-text]"
                                    size={scale(24)}
                                    icon="&#xe64e;"
                                />
                            </Pressable>
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text-subtle] text-[12px] text-nowrap"
                            >
                                {`${t('swaptrade_share_text_save_image')}`}
                            </AppText>
                        </View>
                        <View className="flex flex-col gap-[4px] items-center">
                            <Pressable
                                className="flex items-center justify-center w-[44px] h-[44px] border rounded-full"
                                onPress={handleCopyLink}
                            >
                                <Icon
                                    className=" text-[--color-text]"
                                    size={scale(24)}
                                    icon="&#xe64d;"
                                />
                            </Pressable>
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text-subtle] text-[12px] text-nowrap"
                            >
                                {`${t('commonall_enterfield_btn_copy_link')}`}
                            </AppText>
                        </View>
                        <View className="flex flex-col gap-[4px] items-center">
                            <Pressable
                                className="flex items-center justify-center w-[44px] h-[44px] rounded-full bg-[--color-text]"
                                onPress={() => handleNavigate('X')}
                            >
                                <Icon
                                    className=" text-[--bg-color]"
                                    size={scale(24)}
                                    icon="&#xe64f;"
                                />
                            </Pressable>
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text-subtle] text-[12px] text-nowrap"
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
                                fontFamily="medium"
                                className="text-[--color-text-subtle] text-[12px] text-nowrap"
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
        width: scale(150),
        height: verticalScale(38),
    },
    bgImage: {
        position: 'absolute',
        width: '100%',
        height: '100%',
    },
}

export default forwardRef(ContractShareDialog)
