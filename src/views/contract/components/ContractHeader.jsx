import { View, Pressable } from 'react-native'
import Animated from 'react-native-reanimated'
import { HStack } from '@/components/ui'
import Icon from '@/components/Icon'
import { useEffect, useState, useCallback, useRef, useMemo } from 'react'
import { useBottomSheetArrowAnimation } from '@/features/trade/contract/hooks/useBottomSheetArrowAnimation'
import navigation from '@/navigation/navigation'
import { favoriteAdd, favoriteDelete } from '@/api/contract'
import { useTranslation } from 'react-i18next'
import { useToast } from '@/hooks/useToast.jsx'
import SkeletonLoading from 'expo-skeleton-loading'
import { useSelector, useDispatch } from 'react-redux'
import { setCurrentContract } from '@/store/slices/contractslices'
import { pubSub } from '@/views/contract/utils/pubsub'
import FavoriteIcon from '@/assets/icon/FavoriteIcon'
import { truncateDecimalTrimZero, formatNumberWithCommasFixed2 } from '@/utils/utils'
import { formatMarketCryptoSpotBaseSymbol } from '@/utils/marketCryptoSpotSymbol'
import { proportStyles } from '@/styles/proportStyles'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import ContractPreviewAssetsDialog from '@/views/contract/components/ContractPreviewAssetsDialog'
import AppText from '@/components/AppText'
import KLineIcon from '@/assets/icon/share/KLineIcon'
import FundIcon from '@/assets/icon/share/FundIcon'
import { proportionalScale, proportionalVerticalScale } from '@/utils/size-matters'
import { jsTheme } from '@/theme/jstheme'

const ContractHeader = ({
    onPressOpen,
    isShow = true,
    realTimeData: externalRealTimeData = null, // 外部传入的实时数据
    useInternalData = true,
    marklist = [],
    contractInfo = null,
    /** 仅现货数字货币详情：无下拉换合约（标题与其它入口一致展示 symbol） */
    spotCryptoDetailLayout = false,
    onFavoriteChange,
    forceFavoriteDark = false,
    /** 合约选择 BottomSheet 展开时标题旁箭头 `rotate-180` 朝上 */
    contractPickerOpen = false,
    /** 骨架屏等用：`'light' | 'dark'`；不传则用 Redux `user.theme` */
    theme: themeProp,
}) => {
    const previewContractAssetsRef = useRef(null)
    const [isCollection, setIsCollection] = useState(false)
    const { theme: themeFromStore, priceColorConfig } = useSelector((state) => state.user)
    const theme = themeProp ?? themeFromStore
    const isLoggedIn = useSelector((state) => state.user.isLoggedIn)
    const favoriteClickAtRef = useRef(0)

    const currentContract = contractInfo
    const [realtimeVersion, setRealtimeVersion] = useState(0)
    const { t } = useTranslation()
    const toast = useToast()
    const { requireLogin } = useRequireLogin()
    const dispatch = useDispatch()
    const {
        animatedStyle: pickerArrowAnimatedStyle,
        openArrow,
        syncArrow,
    } = useBottomSheetArrowAnimation()

    useEffect(() => {
        syncArrow(contractPickerOpen)
    }, [contractPickerOpen, syncArrow])

    const handlePressOpen = useCallback(() => {
        openArrow()
        onPressOpen?.()
    }, [onPressOpen, openArrow])

    const RealTimeDataRef = useRef(null)
    const lastHeaderCloseRef = useRef(null)
    const fallbackTimerRef = useRef(null)
    const [useFallback, setUseFallback] = useState(false)
    const backgroundColor = theme === 'light' ? '#d9d9d9' : '#555555'
    const highlightColor = theme === 'light' ? '#ffffff' : '#666666'
    const favoriteIconProps = forceFavoriteDark
        ? {
              fill: isCollection ? '#FEAE2B' : '#000000',
              borderColor: isCollection ? '#FEAE2B' : '#ffffff',
          }
        : {}
    useEffect(() => {
        const unsubscribe = pubSub.subscribe(
            'RealTimeData',
            (data) => {
                const publishedSymbol = data.symbol?.split(':')?.[1]
                if (publishedSymbol !== currentContract?.symbol) return
                RealTimeDataRef.current = data
                // RealTimeDataRef 是 ref，不会触发渲染。
                // 通过 close 变化来触发一次渲染，让 price/change 展示保持跟 Order 同步。
                const nextClose = data?.close
                if (nextClose != null && nextClose !== lastHeaderCloseRef.current) {
                    lastHeaderCloseRef.current = nextClose
                    setRealtimeVersion((v) => v + 1)
                }
            },
            { immediate: false },
        )

        return () => {
            unsubscribe && unsubscribe()
        }
    }, [currentContract?.symbol])

    useEffect(() => {
        // 切币种时先清空旧tick，避免短时间展示上一币种价格
        RealTimeDataRef.current = null
        lastHeaderCloseRef.current = null
        setUseFallback(false)
        setRealtimeVersion((v) => v + 1)

        clearTimeout(fallbackTimerRef.current)
        fallbackTimerRef.current = setTimeout(() => {
            if (RealTimeDataRef.current == null) {
                setUseFallback(true)
            }
        }, 3000)

        return () => clearTimeout(fallbackTimerRef.current)
    }, [currentContract?.symbol, currentContract?.type])

    const RealTimeData = RealTimeDataRef.current

    // 直接使用k先推送数据，3秒内无实时数据则兜底用 currentContract
    const currentPrice = RealTimeData?.close ?? (useFallback ? currentContract?.price : undefined)
    const currentChange =
        RealTimeData?.change ?? (useFallback ? currentContract?.diffValue : undefined)
    const currentChangePercent =
        RealTimeData?.change_prec ?? (useFallback ? currentContract?.upDownsScope : undefined)
    const changeColor =
        currentChange < 0
            ? priceColorConfig?.downColor || '#FF5000'
            : currentChange > 0
              ? priceColorConfig?.upColor || '#00C805'
              : jsTheme[theme].colorTextWeak

    // 处理收藏/取消收藏
    const handleToggleFavorite = useCallback(() => {
        requireLogin(async () => {
            if (!currentContract?.symbol || !currentContract?.type) return
            const now = Date.now()
            if (now - favoriteClickAtRef.current < 2000) return
            favoriteClickAtRef.current = now

            const apiCall = isCollection ? favoriteDelete : favoriteAdd
            const message = isCollection ? t('stonks_remove_favorite') : t('stonks_add_favorite')

            try {
                await apiCall({
                    symbol: String(currentContract.symbol),
                    type: currentContract.type === 3 ? 3 : 2,
                })

                toast.show({
                    message,
                    type: 'success',
                })

                const newFavorite = isCollection ? 0 : 1
                dispatch(setCurrentContract((prev) => ({ ...prev, is_favorite: newFavorite })))
                onFavoriteChange?.(newFavorite)
                setIsCollection(!isCollection)
            } catch (error) {
                console.error('Toggle favorite error:', error)
                toast.show({
                    message: t('未能添加收藏'),
                })
            }
        })
    }, [requireLogin, currentContract, isCollection, toast, t, dispatch, onFavoriteChange])

    useEffect(() => {
        setIsCollection(currentContract?.is_favorite === 1)
    }, [currentContract?.is_favorite])

    // 缓存合约符号
    const displaySymbol = useMemo(() => {
        if (!currentContract?.symbol) return ''
        return currentContract.type === 1 ? currentContract.symbol + 'USDT' : currentContract.symbol
    }, [currentContract?.symbol, currentContract?.type])

    /** 与行情列表同一套去尾部 USDT；整行主色，不再单独弱化 `/ USDT` */
    const spotCryptoFullTitle = useMemo(() => {
        const base =
            formatMarketCryptoSpotBaseSymbol(currentContract?.symbol) ||
            String(currentContract?.symbol || '')
        return `${base} / USDT`
    }, [currentContract?.symbol])

    // 缓存价格（现货数字货币详情：固定展示两位小数，与稿面一致）
    const priceDisplay = useMemo(() => {
        if (currentPrice === undefined || currentPrice === null || currentPrice === '') {
            return '$0.00'
        }
        if (spotCryptoDetailLayout) {
            return '$' + formatNumberWithCommasFixed2(currentPrice, '0.00')
        }
        return (
            '$' +
            formatNumberWithCommasFixed2(currentPrice, '0.00', currentContract?.pricePrecision)
        )
    }, [currentPrice, currentContract?.pricePrecision, spotCryptoDetailLayout])

    // 缓存涨跌幅（现货数字货币详情：金额与百分比均保留两位小数）
    const changeDisplay = useMemo(() => {
        const diffValue = currentChange || 0
        const pctRaw = currentChangePercent ?? '0.00'
        const prefix = diffValue > 0 ? '+$' : '-$'
        const value = Number(Math.abs(diffValue))
        if (spotCryptoDetailLayout) {
            const pctNum = Number(pctRaw)
            const pctStr = Number.isFinite(pctNum) ? pctNum.toFixed(2) : String(pctRaw)
            return `${prefix}${value.toFixed(2)} (${pctStr}%)`
        }
        return `${prefix}${value} (${pctRaw}%)`
    }, [currentChange, currentChangePercent, spotCryptoDetailLayout])

    // 没获取到 当前的实时价格时应该也加载骨架屏
    if (!currentContract?.symbol || !currentContract?.type) {
        return (
            <View className="">
                <HStack
                    className="items-center justify-between"
                    style={[proportStyles.pt16, proportStyles.pb16]}
                >
                    <SkeletonLoading background={backgroundColor} highlight={highlightColor}>
                        <View style={proportStyles.gap8}>
                            <View className="flex-row items-center justify-between w-full">
                                <View className="flex-row items-center" style={proportStyles.gap4}>
                                    <View className="bg-[#adadad]" style={styles.skeletonSymbol} />
                                    <View className="bg-[#adadad]" style={styles.skeletonTag} />
                                    <View className="bg-[#adadad]" style={styles.skeletonArrow} />
                                </View>
                                <View className="flex-row items-center" style={proportStyles.gap16}>
                                    {isLoggedIn && !spotCryptoDetailLayout ? (
                                        <View
                                            className="rounded-full bg-[#adadad]"
                                            style={styles.skeletonFavoriteIcon}
                                        />
                                    ) : null}
                                    {isShow ? (
                                        <>
                                            <View
                                                className="rounded-full bg-[#adadad]"
                                                style={styles.skeletonToolIcon}
                                            />
                                            <View
                                                className="rounded-full bg-[#adadad]"
                                                style={styles.skeletonToolIcon}
                                            />
                                        </>
                                    ) : null}
                                </View>
                            </View>
                            <View className="flex-row items-center" style={proportStyles.gap4}>
                                <View className="bg-[#adadad]" style={styles.skeletonPrice} />
                                <View className="bg-[#adadad]" style={styles.skeletonChange} />
                            </View>
                        </View>
                    </SkeletonLoading>
                </HStack>
            </View>
        )
    }

    return (
        <>
            <View className="">
                <HStack
                    className="items-center justify-between"
                    style={[proportStyles.pt16, proportStyles.pb16]}
                >
                    <View>
                        <View className="flex-row items-center justify-between w-full">
                            <Pressable onPress={handlePressOpen} disabled={!onPressOpen}>
                                <View className="flex-row items-center" style={proportStyles.gap4}>
                                    <AppText
                                        fontFamily="medium"
                                        className="font-bold text-[--color-text]"
                                        style={proportStyles.fs20}
                                        useFontForAllLanguages
                                    >
                                        {spotCryptoDetailLayout
                                            ? spotCryptoFullTitle
                                            : displaySymbol}
                                    </AppText>
                                    {!spotCryptoDetailLayout ? (
                                        <>
                                            <View
                                                style={[
                                                    proportStyles.pv2,
                                                    proportStyles.ph6,
                                                    proportStyles.br4,
                                                ]}
                                                className="bg-[--color-bg-perpetual-t16]"
                                            >
                                                <AppText
                                                    fontFamily="medium"
                                                    className="text-[--color-text-perpetual] text-center font-[400]"
                                                    style={proportStyles.fs12}
                                                >
                                                    {t('trade_pricelist_subtab_perpetual')}
                                                </AppText>
                                            </View>
                                            <Animated.View style={pickerArrowAnimatedStyle}>
                                                <Icon
                                                    size={proportStyles.h16.height}
                                                    className="text-[--color-text]"
                                                    icon="&#xe638;"
                                                />
                                            </Animated.View>
                                        </>
                                    ) : null}
                                </View>
                            </Pressable>
                            <View className="flex-row items-center" style={proportStyles.gap16}>
                                {isLoggedIn && !spotCryptoDetailLayout && (
                                    <Pressable hitSlop={8} onPress={handleToggleFavorite}>
                                        <FavoriteIcon
                                            {...favoriteIconProps}
                                            isCheck={isCollection}
                                        />
                                    </Pressable>
                                )}

                                {isShow && (
                                    <>
                                        <Pressable
                                            onPress={() =>
                                                previewContractAssetsRef?.current?.open()
                                            }
                                        >
                                            <FundIcon size={18} />
                                        </Pressable>
                                        <Pressable
                                            onPress={() => {
                                                // 跳转详情页时显式带上 symbol/type，避免详情页订阅时缺少必要字段（useTradingData 依赖 currentContract.type）。
                                                navigation.replace('ContractDetails', {
                                                    symbol: currentContract?.symbol,
                                                    type: currentContract?.type,
                                                    contractInfo: currentContract,
                                                })
                                            }}
                                        >
                                            <KLineIcon size={20} />
                                        </Pressable>
                                    </>
                                )}
                            </View>
                        </View>

                        <View className="flex-row items-center" style={proportStyles.gap4}>
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text]"
                                style={proportStyles.fs14}
                                useFontForAllLanguages
                            >
                                {priceDisplay}
                            </AppText>
                            <AppText
                                fontFamily="medium"
                                style={[proportStyles.fs12, { color: changeColor }]}
                                useFontForAllLanguages
                            >
                                {changeDisplay}
                            </AppText>
                        </View>
                    </View>
                </HStack>
            </View>
            <ContractPreviewAssetsDialog ref={previewContractAssetsRef} />
        </>
    )
}

export default ContractHeader

const styles = {
    favoriteHitSlop: {
        top: proportStyles.h40.height,
        bottom: proportStyles.h40.height,
        left: proportStyles.w40.width,
        right: proportStyles.w40.width,
    },
    skeletonSymbol: {
        width: proportionalScale(88),
        height: proportionalVerticalScale(24),
        borderRadius: proportStyles.br4.borderRadius,
    },
    skeletonTag: {
        width: proportionalScale(54),
        height: proportionalVerticalScale(20),
        borderRadius: proportStyles.br4.borderRadius,
    },
    skeletonArrow: {
        width: proportionalScale(16),
        height: proportionalVerticalScale(16),
        borderRadius: proportStyles.br4.borderRadius,
    },
    skeletonFavoriteIcon: {
        width: proportionalScale(20),
        height: proportionalVerticalScale(20),
    },
    skeletonToolIcon: {
        width: proportionalScale(20),
        height: proportionalVerticalScale(20),
    },
    skeletonPrice: {
        width: proportionalScale(92),
        height: proportionalVerticalScale(16),
        borderRadius: proportStyles.br4.borderRadius,
    },
    skeletonChange: {
        width: proportionalScale(128),
        height: proportionalVerticalScale(14),
        borderRadius: proportStyles.br4.borderRadius,
    },
}
