import React, { useRef, forwardRef, useImperativeHandle, useState, useEffect } from 'react'
import { View, Text, Pressable, Image, TouchableOpacity } from 'react-native'
import BottomCard from '@/components/BottomCard'
import SettingRow from '@/components/SettingRow'
import Icon from '@/components/Icon'
import ViewShot from 'react-native-view-shot'
import { useTranslation } from 'react-i18next'
import { HStack, VStack } from '@/components/ui'
import ShareLogo2 from '@/assets/images/share/share-logo2.png'
import logo from '../../../../assets/launchDarkSmall.png'
import QRCode from 'react-native-qrcode-svg'
import { getInviteCode } from '@/api/invite.js'
import * as MediaLibrary from 'expo-media-library'
import * as Linking from 'expo-linking'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import { useToast } from '@/hooks/useToast.jsx'
import { truncateDecimals } from '@/utils/utils.js'
import { isEmpty } from '@/views/contract/utils/index.js'
import BigNumber from 'bignumber.js'
import { scale, verticalScale } from '@/utils/size-matters'
import { pubSub } from '@/views/contract/utils/pubsub'

const ContractShareDialog = ({}, ref) => {
    const [currentPosition, setCurrentPosition] = useState({
        pnl: 0,
        rateReturn: 0,
        markPrice: 0,
    })
    const [url, setUrl] = useState('')
    const toast = useToast()
    const bottomSheetRef = useRef(null)
    const imageRef = useRef(null)
    const { t } = useTranslation()

    const getUsTradeCode = async () => {
        const usTradeCode = await getInviteCode()

        if (usTradeCode.extra.code == 0) {
            const currentUrl = `${process.env.EXPO_PUBLIC_VITE_API_PATH}?code=${usTradeCode.data}`
            setUrl(currentUrl)
        }
    }

    const onSaveImageAsync = async () => {
        try {
            const localUri = await imageRef.current?.capture?.()
            if (!localUri) {
                toast.show({
                    message: t('commonall_error_toast'),
                    type: 'error',
                    duration: 2000,
                    position: 'top',
                    offset: -80,
                })
                return
            }
            const assetUri = localUri.startsWith('file://') ? localUri : `file://${localUri}`
            await MediaLibrary.saveToLibraryAsync(assetUri)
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
            toast.show({
                message: t('commonall_error_toast'),
                type: 'error',
                duration: 2000,
                position: 'top',
                offset: -80,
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
            message: t('commonall_no_permission_toast'),
            type: 'error',
            duration: 2000,
            position: 'top',
            offset: -80,
        })
    }

    const handleCopyLink = () => {
        if (!url) return

        useCopyToClipboard(url)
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
                        `https://t.me/share/url?text=MSX&url=${encodeURIComponent(url)}`,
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
            getUsTradeCode()
            bottomSheetRef.current?.open()
        },
    }))
    return (
        <BottomCard ref={bottomSheetRef} snapPoints={['80%']}>
            <View className="px-3 pb-4 border-b border-[--color-background-primary100]">
                <SettingRow
                    leftContent={{
                        value: '分享',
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
                <ViewShot ref={imageRef} options={{ format: 'jpg', quality: 0.9 }}>
                    <VStack className=" rounded-[12px] bg-black relative pt-5 px-4">
                        <HStack className="items-center justify-between">
                            <View className="flex items-center gap-[8px]">
                                <Image source={logo} style={styles.logo} contentFit="contain" />
                            </View>
                            <Text className="text-[#fff]">
                                {/* {addressAbbreviationOther(address, 6, 4)} */}
                            </Text>
                        </HStack>
                        <HStack className="items-center justify-between w-full">
                            <View className="flex flex-col justify-center gap-4">
                                <VStack>
                                    <Text className="text-[18px] text-[#fff] font-[600]">
                                        {`${currentPosition?.symbol} ${t('swaptrade_token_detail_label_pnl')}`}
                                    </Text>
                                    <Text
                                        className={`text-[28px] font-[600] ${
                                            Number(currentPosition?.pnl) < 0
                                                ? 'text-[--color-text-down]'
                                                : Number(currentPosition?.pnl) > 0
                                                  ? 'text-[--color-text-up]'
                                                  : 'text-[--color-text-weak]'
                                        }`}
                                    >
                                        {`${
                                            Number(currentPosition?.pnl) > 0
                                                ? '+$' + Number(currentPosition?.pnl).toFixed(2)
                                                : Number(currentPosition?.pnl).toFixed(2) < 0
                                                  ? '-' +
                                                    Math.abs(currentPosition?.pnl).toFixed(2)
                                                  : '$' + Number(currentPosition?.pnl).toFixed(2)
                                        }`}
                                    </Text>
                                    <Text
                                        className={`text-[18px] font-[600] ${
                                            Number(currentPosition?.rateReturn) < 0
                                                ? 'text-[--color-text-down]'
                                                : Number(currentPosition?.rateReturn) > 0
                                                  ? 'text-[--color-text-up]'
                                                  : 'text-[--color-text-weak]'
                                        }`}
                                    >
                                        {`${
                                            Number(currentPosition?.rateReturn) > 0
                                                ? '+' +
                                                  Number(currentPosition?.rateReturn).toFixed(2) +
                                                  '%'
                                                : Number(currentPosition?.rateReturn) < 0
                                                  ? '-' +
                                                    Math.abs(
                                                        Number(currentPosition?.rateReturn),
                                                    ).toFixed(2) +
                                                    '%'
                                                  : Number(currentPosition?.rateReturn).toFixed(2) +
                                                    '%'
                                        }`}
                                    </Text>
                                </VStack>
                                <VStack className=" gap-[12px]">
                                    <VStack>
                                        <Text className="text-[--color-text-subtle]">
                                            {`${t('stonks_opening_prices')} `}
                                        </Text>
                                        <Text className="text-[#fff]">{`${currentPosition?.avgPrice}`}</Text>
                                    </VStack>
                                    <VStack>
                                        {currentPosition?.entrance === 'myPosition' ? (
                                            <>
                                                <Text className="text-[--color-text-subtle]">
                                                    {`${t('stonks_mark_price')} `}
                                                </Text>
                                                <Text className="text-[#fff]">{`$${currentPosition?.markPrice}`}</Text>
                                            </>
                                        ) : (
                                            <>
                                                <Text className="text-[--color-text-subtle]">
                                                    {`${t('stonks_closing_price')} `}
                                                </Text>
                                                <Text className="text-[#fff]">{`$${currentPosition?.closePrice}`}</Text>
                                            </>
                                        )}
                                    </VStack>
                                </VStack>
                            </View>

                            <Image
                                source={ShareLogo2}
                                style={styles.shareImage}
                                contentFit="contain"
                            />
                        </HStack>
                        {url != '' && (
                            <View className="absolute p-2 bg-white rounded-md right-4 bottom-4">
                                <QRCode value={url} size={scale(80)} level="M" />
                            </View>
                        )}
                    </VStack>
                </ViewShot>
                <View className=" flex-col gap-[12px] pt-5">
                    <Text className="text-[--color-text-subtle] text-[14px] font-[400] leading-[20px] ">
                        {t('stonks_share_allow_click')}
                        {currentPosition?.symbol + '.M'}
                    </Text>
                    <HStack className=" items-start gap-[16px] ">
                        <View className="flex flex-col gap-[4px] items-center">
                            <TouchableOpacity
                                className="flex items-center justify-center w-[44px] h-[44px] border rounded-full cursor-pointer"
                                onPress={() => {
                                    checkHandle()
                                }}
                            >
                                <Icon
                                    className=" text-[--color-text]"
                                    size={scale(24)}
                                    icon="&#xe64e;"
                                />
                            </TouchableOpacity>
                            <Text className="text-[--color-text-subtle] text-[12px] text-nowrap">
                                {`${t('swaptrade_share_text_save_image')}`}
                            </Text>
                        </View>
                        <View className="flex flex-col gap-[4px] items-center">
                            <TouchableOpacity
                                className="flex items-center justify-center w-[44px] h-[44px] border rounded-full"
                                onPress={handleCopyLink}
                            >
                                <Icon
                                    className=" text-[--color-text]"
                                    size={scale(24)}
                                    icon="&#xe64d;"
                                />
                            </TouchableOpacity>
                            <Text className="text-[--color-text-subtle] text-[12px] text-nowrap">
                                {`${t('commonall_enterfield_btn_copy_link')}`}
                            </Text>
                        </View>
                        <View className="flex flex-col gap-[4px] items-center">
                            <TouchableOpacity
                                className="flex items-center justify-center w-[44px] h-[44px] rounded-full bg-[--color-text]"
                                onPress={() => handleNavigate('X')}
                            >
                                <Icon
                                    className=" text-[--bg-color]"
                                    size={scale(24)}
                                    icon="&#xe64f;"
                                />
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
                                <Icon
                                    className="text-[--bg-color]"
                                    size={scale(20)}
                                    icon="&#xe650;"
                                />
                            </TouchableOpacity>
                            <Text className="text-[--color-text-subtle] text-[12px] text-nowrap">
                                Telegram
                            </Text>
                        </View>
                    </HStack>
                </View>
            </View>
        </BottomCard>
    )
}

const styles = {
    logo: {
        width: scale(130),
        height: verticalScale(36),
    },
    shareImage: {
        width: '60%',
        height: verticalScale(330),
    },
}

export default forwardRef(ContractShareDialog)
