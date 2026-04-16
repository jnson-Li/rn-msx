import { View, Text, TouchableOpacity, Pressable } from 'react-native'
import { HStack } from '@/components/ui'
import Icon from '@/components/Icon'
import { useEffect, useState, useCallback, useRef, useMemo } from 'react'
import navigation from '@/navigation/navigation'
import {
    getContractFundingRate,
    getStockContractUserConfig,
    favoriteAdd,
    favoriteDelete,
} from '@/api/contract'
import { useCountDown } from '@/hooks/useCountDown'
import { useTranslation } from 'react-i18next'
import { useToast } from '@/hooks/useToast.jsx'
import SkeletonLoading from 'expo-skeleton-loading'
import { useIsFocused } from '@react-navigation/native'
import { useSelector, useDispatch } from 'react-redux'
import { setContractUserConfig } from '@/store/slices/contractslices'
import { pubSub } from '@/views/contract/utils/pubsub'
import FavoriteIcon from '@/assets/icon/FavoriteIcon'
import { truncateDecimalTrimZero } from '@/utils/utils'
import { scale, verticalScale } from '@/utils/size-matters'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import ContractPreviewAssetsDialog from '@/views/contract/components/ContractPreviewAssetsDialog'
import ContractMoneyRateDialog from '@/views/contract/components/ContractMoneyRateDialog'
import ContractSwitchMarginDialog from '@/views/contract/components/ContractSwitchMarginDialog'
import ContractLeverageDialog from '@/views/contract/components/ContractLeverageDialog'
const ContractHeader = ({
    onPressOpen,
    isShow = true,
    realTimeData: externalRealTimeData = null, // 外部传入的实时数据
    useInternalData = true,
    marklist = [],
}) => {
    const previewContractAssetsRef = useRef(null)
    const moneyRateRef = useRef(null)
    const switchMarginRef = useRef(null)
    const leverageRef = useRef(null)
    const [moneyRate, setMoneyRate] = useState({})
    const [isCollection, setIsCollection] = useState(false)
    const theme = useSelector((state) => state.user.theme)
    const dispatch = useDispatch()

    // const resolution = useSelector((state) => state.contract.resolution || '15m')
    const favoriteClickAtRef = useRef(0)

    const userConfig = useSelector((state) => state.contract.contractUserConfig)
    const currentContract = useSelector((state) => state.contract.currentContract)
    //
    const [realtimeVersion, setRealtimeVersion] = useState(0)
    const isFocused = useIsFocused()
    const { t } = useTranslation()
    const toast = useToast()
    const { requireLogin } = useRequireLogin()

    const countdownTimeoutRef = useRef(null)
    const RealTimeDataRef = useRef(null)
    const lastHeaderCloseRef = useRef(null)

    useEffect(() => {
        const unsubscribe = pubSub.subscribe(
            'RealTimeData',
            (data) => {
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
    }, [])
    // console.log('RealTimeDataRef.current', RealTimeDataRef.current)

    useEffect(() => {
        // 切币种时先清空旧tick，避免短时间展示上一币种价格
        RealTimeDataRef.current = null
        lastHeaderCloseRef.current = null
        setRealtimeVersion((v) => v + 1)
    }, [currentContract?.symbol, currentContract?.type])

    const RealTimeData = RealTimeDataRef.current

    const currentPrice = RealTimeData?.close ?? currentContract?.price
    const currentChange = RealTimeData?.change ?? currentContract?.diffValue
    const currentChangePercent = RealTimeData?.change_prec ?? currentContract?.upDownsScope

    const { hours, minutes, seconds } = useCountDown(moneyRate?.fundingTime || 0, true)

    // 获取用户配置
    const fetchUserConfig = useCallback(async () => {
        if (!isFocused) return
        if (!currentContract?.symbol || !currentContract?.type) return

        try {
            const res = await getStockContractUserConfig({
                coType: currentContract.type,
                symbol: String(currentContract.symbol),
            })

            if (res?.data) {
                dispatch(setContractUserConfig(res.data))
            }
        } catch (err) {
            if (err.name !== 'AbortError') {
                console.error('fetchUserConfig error:', err)
            }
        }
    }, [currentContract?.symbol, currentContract?.type, isFocused])

    // 获取资金费率
    const fetchFundingRate = useCallback(async () => {
        if (!isFocused) return
        if (!currentContract?.symbol || !currentContract?.type) return

        try {
            const res = await getContractFundingRate({
                coType: currentContract.type,
                symbol: String(currentContract.symbol),
            })

            if (res?.data) {
                setMoneyRate(res.data)
            }
        } catch (err) {
            if (err.name !== 'AbortError') {
                console.error('fetchFundingRate error:', err)
            }
        }
    }, [currentContract?.symbol, currentContract?.type, isFocused])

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
                    // type: 'success',
                    // duration: 2000,
                    // position: 'top',
                    // offset: -80,
                })

                setIsCollection(!isCollection)
            } catch (error) {
                console.error('Toggle favorite error:', error)
                toast.show({
                    message: t('未能添加收藏'),
                    // type: 'error',
                    // duration: 2000,
                    // position: 'top',
                    // offset: -80,
                })
            }
        })
    }, [requireLogin, currentContract, isCollection, toast, t])

    useEffect(() => {
        if (currentContract?.symbol) {
            fetchUserConfig()
            fetchFundingRate()
        }
    }, [currentContract?.symbol, fetchUserConfig, fetchFundingRate])

    useEffect(() => {
        setIsCollection(currentContract?.is_favorite === 1)
    }, [currentContract?.is_favorite])

    useEffect(() => {
        // 优化 提前返回 避免不必要的计算
        if (hours > 0 || minutes > 0 || seconds > 1) return

        const isZero = (value) => value === 0 || value === '0' || value === '00'

        if (isZero(hours) && isZero(minutes) && isZero(seconds) && moneyRate?.fundingTime) {
            if (countdownTimeoutRef.current) {
                clearTimeout(countdownTimeoutRef.current)
            }

            countdownTimeoutRef.current = setTimeout(() => {
                fetchFundingRate()
            }, 1000)
        }
    }, [hours, minutes, seconds, moneyRate?.fundingTime, fetchFundingRate])

    useEffect(() => {
        if (!isFocused) return
        return () => {
            if (countdownTimeoutRef.current) {
                clearTimeout(countdownTimeoutRef.current)
            }
        }
    }, [isFocused])

    // const displayData = useMemo(() => {
    //     if (!contractDetail) return null

    //     const baseData = { ...contractDetail }

    //     if (RealTimeData) {
    //         const { close, change, change_prec } = RealTimeData
    //         if (close) baseData.price = close
    //         if (change) baseData.diffValue = change
    //         if (change_prec) baseData.upDownsScope = change_prec
    //     }

    //     return baseData
    // }, [contractDetail, RealTimeData])

    // 缓存合约符号
    const displaySymbol = useMemo(() => {
        if (!currentContract?.symbol) return ''
        return currentContract.type === 1 ? currentContract.symbol + 'USDT' : currentContract.symbol
    }, [currentContract?.symbol, currentContract?.type])

    // 缓存价格
    const priceDisplay = useMemo(() => {
        if (!currentPrice) return '$0.00'
        return '$' + truncateDecimalTrimZero(currentPrice, currentContract?.pricePrecision)
    }, [currentPrice, currentContract?.pricePrecision])

    // 缓存涨跌幅
    const changeDisplay = useMemo(() => {
        const diffValue = currentChange || 0
        const upDownsScope = currentChangePercent || '0.00'
        const prefix = diffValue > 0 ? '+$' : '-$'
        const value = Number(Math.abs(diffValue))
        return `${prefix}${value} (${upDownsScope}%)`
    }, [currentChange, currentChangePercent])

    // 没获取到 当前的实时价格时应该也加载骨架屏
    if (!currentContract?.symbol) {
        return (
            <View className="">
                <HStack className="items-center justify-between pt-4 pb-4">
                    <SkeletonLoading background="#adadad" highlight="#ffffff">
                        <View className="gap-[8px]">
                            <View className="flex-row items-center justify-between w-full">
                                <View className="flex-row items-center gap-[4px]">
                                    <View className="w-[60px] h-[24px] rounded-[4px] bg-[#adadad]" />
                                    <View className="w-[32px] h-[18px] rounded-[4px] bg-[#adadad]" />
                                    <View className="w-[16px] h-[16px] rounded-full bg-[#adadad]" />
                                </View>
                                <View className="flex-row items-center gap-[16px]">
                                    <View className="w-[22px] h-[22px] rounded-full bg-[#adadad]" />
                                    <View className="w-[22px] h-[22px] rounded-full bg-[#adadad]" />
                                    <View className="w-[22px] h-[22px] rounded-full bg-[#adadad]" />
                                </View>
                            </View>
                            <View className="flex-row items-center gap-[4px]">
                                <View className="w-[80px] h-[16px] rounded-[4px] bg-[#adadad]" />
                                <View className="w-[100px] h-[14px] rounded-[4px] bg-[#adadad]" />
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
            <HStack className="items-center justify-between pt-4 pb-4">
                <View>
                    <View className="flex-row items-center justify-between w-full">
                        <Pressable onPress={onPressOpen}>
                            <View className="flex-row items-center gap-[4px]">
                                <Text className="text-[20px] font-bold text-[--color-text]">
                                    {displaySymbol}
                                </Text>
                                <View
                                    className="pb-[2px] pt-[1px] px-[4px]  rounded-[4px]"
                                    style={{ backgroundColor: 'rgba(254, 174, 43, 0.20)' }}
                                >
                                    <Text className="text-[#FEAE2B] text-center text-[12px] font-[400]">
                                        {t('trade_pricelist_subtab_perpetual')}
                                    </Text>
                                </View>
                                <Icon size={scale(16)} color="--color-text" icon="&#xe638;" />
                            </View>
                        </Pressable>
                        <View className="flex-row items-center gap-[16px]">
                            <Pressable
                                hitSlop={styles.favoriteHitSlop}
                                onPress={handleToggleFavorite}
                            >
                                <FavoriteIcon
                                    borderColor={isCollection ? '#FEAE2B' : '#afafaf'}
                                    fill={
                                        isCollection
                                            ? '#FEAE2B'
                                            : theme === 'dark'
                                              ? '#000'
                                              : '#fff'
                                    }
                                    size={scale(22)}
                                />
                            </Pressable>
                            {isShow && (
                                <>
                                    <Pressable
                                        onPress={() => previewContractAssetsRef?.current?.open()}
                                    >
                                        <Icon
                                            size={scale(22)}
                                            color="--color-text"
                                            icon="&#xe670;"
                                        />
                                    </Pressable>
                                    <Pressable
                                        onPress={() => {
                                            // 跳转详情页时显式带上 symbol/type，避免详情页订阅时缺少必要字段（useTradingData 依赖 currentContract.type）。
                                            navigation.navigate('ContractDetails', {
                                                symbol: currentContract?.symbol,
                                                type: currentContract?.type,
                                            })
                                        }}
                                    >
                                        <Text className="iconfont text-[--color-text] text-[22px]">
                                            &#xe671;
                                        </Text>
                                    </Pressable>
                                </>
                            )}
                        </View>
                    </View>

                    <View className="flex-row items-center gap-[4px]">
                        <Text className="text-[--color-text] text-[14px]">{priceDisplay}</Text>
                        <Text
                            className={`text-[${currentChange > 0 ? '--color-text-up' : '--color-text-down'}] text-[12px]`}
                        >
                            {changeDisplay}
                        </Text>
                    </View>
                </View>
            </HStack>

            {isShow && userConfig && (
                <HStack className="items-center justify-between w-full gap-3">
                    <View className="flex-row items-center gap-2" style={{ width: '60%' }}>
                        <Pressable
                            onPress={() => switchMarginRef?.current?.open()}
                            style={{ width: '50%' }}
                            className="flex-row items-center justify-between h-[36px] rounded-[8px] bg-[--color-background-primary100] py-2.5 px-4"
                        >
                            <Text className="text-[14px] text-[--color-text] font-[500]">
                                {userConfig?.marginMode === 1
                                    ? t('trade_charts_subtitle_riskreward_crossposition')
                                    : t('trade_charts_subtitle_riskreward_isoposition')}
                            </Text>
                            <Icon size={scale(16)} color="--color-text" icon="&#xe638;" />
                        </Pressable>

                        <Pressable
                            onPress={() => leverageRef?.current?.open()}
                            style={{ width: '40%' }}
                            className="flex-row items-center justify-between h-[36px] rounded-[8px] bg-[--color-background-primary100] py-2.5 px-4"
                        >
                            <Text className="text-[14px] text-[--color-text] font-[500]">
                                {userConfig?.leverage || 1}X
                            </Text>
                            <Icon size={scale(16)} color="--color-text" icon="&#xe638;" />
                        </Pressable>
                    </View>

                    <Pressable
                        onPress={() => moneyRateRef?.current?.open(moneyRate?.fundingRate || 0)}
                        className="flex-col items-end flex-1 flex-nowrap"
                    >
                        <Text className="text-[--color-text-subtle] border-b border-dashed border-[--color-background-primary100] text-[12px] whitespace-nowrap">
                            {t('stonks_funding_rate') + '/' + t('stonks_coundown')}
                        </Text>
                        <Text className="text-[--color-text] text-[12px] font-[500] truncate ">
                            {(moneyRate?.fundingRate || 0) + '%'}/{hours}:{minutes}:{seconds}
                        </Text>
                    </Pressable>
                </HStack>
            )}
        </View>
        <ContractPreviewAssetsDialog ref={previewContractAssetsRef} />
        <ContractMoneyRateDialog ref={moneyRateRef} />
        <ContractSwitchMarginDialog ref={switchMarginRef} />
        <ContractLeverageDialog ref={leverageRef} />
        </>
    )
}

export default ContractHeader

const styles = {
    favoriteHitSlop: {
        top: verticalScale(40),
        bottom: verticalScale(40),
        left: scale(40),
        right: scale(40),
    },
}
