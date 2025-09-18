import { View, Text, TouchableOpacity, Pressable } from 'react-native'
import { HStack } from '@/components/ui'
import Icon from '@/components/Icon'
import { useEffect, useState, useCallback, useRef, useMemo } from 'react'
import navigation from '@/navigation/navigation'
import {
    getContractFundingRate,
    getStockContractUserConfig,
    getStockContractDetailBySymbol,
    favoriteAdd,
    favoriteDelete,
} from '@/api/contract'
import { useCountDown } from '@/hooks/useCountDown'
import { useTranslation } from 'react-i18next'
import { useToast } from '@/hooks/useToast.jsx'
import { useTradingData } from '@/hooks/useTradingData'
import SkeletonLoading from 'expo-skeleton-loading'
import { useIsFocused } from '@react-navigation/native'
import { useSelector, useDispatch } from 'react-redux'
import { setContractUserConfig } from '@/store/slices/contractslices'

const ContractHeader = ({
    symbol,
    onPressOpen,
    previewContractAssetsRef,
    moneyRateRef,
    switchMarginRef,
    leverageRef,
    isShow = true,
    realTimeData: externalRealTimeData = null, // 外部传入的实时数据
    useInternalData = true,
    marklist = [],
}) => {
    const [contractDetail, setContractDetail] = useState(null)
    const [moneyRate, setMoneyRate] = useState({})
    const [isCollection, setIsCollection] = useState(false)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    const dispatch = useDispatch()

    // const resolution = useSelector((state) => state.contract.resolution || '15m')

    const userConfig = useSelector((state) => state.contract.contractUserConfig)

    const isFocused = useIsFocused()
    const { t } = useTranslation()
    const toast = useToast()

    const countdownTimeoutRef = useRef(null)

    const cleanSymbol = useMemo(
        () => (symbol ? String(symbol).replace('.M-USD', '') : null),
        [symbol],
    )

    //  不在区分内部数据和外部数据
    // const shouldUseInternalHook = useInternalData && !externalRealTimeData

    // const { data: internalRealTimeData, isConnected } = useTradingData(
    //     shouldUseInternalHook ? contractDetail?.symbol : null,
    //     shouldUseInternalHook ? contractDetail?.type : null,
    //     shouldUseInternalHook ? resolution : null,
    //     marklist,
    // )

    // const activeRealTimeData = useMemo(() => {
    //     // 优先使用外部传入的数据，如果没有则使用内部数据
    //     return externalRealTimeData || internalRealTimeData
    // }, [externalRealTimeData, internalRealTimeData])

    // 使用稳定的hook 获取k线
    const { data: RealTimeData } = useTradingData()

    const { hours, minutes, seconds } = useCountDown(moneyRate?.fundingTime || 0, true)

    // 获取合约详情
    const fetchContractDetail = useCallback(async () => {
        if (!cleanSymbol || !isFocused) return

        setLoading(true)
        setError(null)

        try {
            const result = await getStockContractDetailBySymbol(cleanSymbol)

            if (result?.data) {
                setContractDetail(result.data)
                setIsCollection(result.data.is_favorite === 1)
            }
        } catch (err) {
            if (err.name !== 'AbortError') {
                console.error('fetchContractDetail error:', err)
                setError(err)
            }
        } finally {
            setLoading(false)
        }
    }, [cleanSymbol, isFocused])

    // 获取用户配置
    const fetchUserConfig = useCallback(async () => {
        if (!contractDetail?.symbol || !contractDetail?.type) return

        try {
            const res = await getStockContractUserConfig({
                coType: contractDetail.type,
                symbol: String(contractDetail.symbol),
            })

            if (res?.data) {
                dispatch(setContractUserConfig(res.data))
            }
        } catch (err) {
            if (err.name !== 'AbortError') {
                console.error('fetchUserConfig error:', err)
            }
        }
    }, [contractDetail?.symbol, contractDetail?.type, isFocused])

    // 获取资金费率
    const fetchFundingRate = useCallback(async () => {
        if (!contractDetail?.symbol || !contractDetail?.type) return

        try {
            const res = await getContractFundingRate({
                coType: contractDetail.type,
                symbol: String(contractDetail.symbol),
            })

            if (res?.data) {
                setMoneyRate(res.data)
            }
        } catch (err) {
            if (err.name !== 'AbortError') {
                console.error('fetchFundingRate error:', err)
            }
        }
    }, [contractDetail?.symbol, contractDetail?.type, isFocused])

    // 处理收藏/取消收藏
    const handleToggleFavorite = useCallback(async () => {
        if (!contractDetail?.symbol || !contractDetail?.type) return

        const apiCall = isCollection ? favoriteDelete : favoriteAdd
        const message = isCollection ? t('取消收藏') : t('添加收藏')

        try {
            await apiCall({
                symbol: String(contractDetail.symbol),
                type: contractDetail.type === 3 ? 3 : 2,
            })

            toast.show({
                message,
                type: 'success',
                duration: 2000,
                position: 'top',
                offset: -80,
            })

            setIsCollection(!isCollection)
        } catch (error) {
            console.error('Toggle favorite error:', error)
            toast.show({
                message: t('未能添加收藏'),
                type: 'error',
                duration: 2000,
                position: 'top',
                offset: -80,
            })
        }
    }, [contractDetail, isCollection, toast, t])

    useEffect(() => {
        fetchContractDetail()
    }, [fetchContractDetail])

    useEffect(() => {
        if (contractDetail) {
            fetchUserConfig()
            fetchFundingRate()
        }
    }, [contractDetail, fetchUserConfig, fetchFundingRate])

    useEffect(() => {
        const isZero = (value) => value === 0 || value === '0' || value === '00'

        if (isZero(hours) && isZero(minutes) && isZero(seconds) && moneyRate?.fundingTime) {
            if (countdownTimeoutRef.current) {
                clearTimeout(countdownTimeoutRef.current)
            }

            countdownTimeoutRef.current = setTimeout(() => {
                fetchFundingRate()
            }, 1000)
        }

        return () => {
            if (countdownTimeoutRef.current) {
                clearTimeout(countdownTimeoutRef.current)
            }
        }
    }, [hours, minutes, seconds, moneyRate?.fundingTime, fetchFundingRate])

    useEffect(() => {
        return () => {
            if (countdownTimeoutRef.current) {
                clearTimeout(countdownTimeoutRef.current)
            }
        }
    }, [])

    const displayData = useMemo(() => {
        if (!contractDetail) return null

        const baseData = { ...contractDetail }

        if (RealTimeData) {
            const { close, change, change_prec } = RealTimeData
            if (close) baseData.price = close
            if (change) baseData.diffValue = change
            if (change_prec) baseData.upDownsScope = change_prec
        }

        return baseData
    }, [contractDetail, RealTimeData])

    // 缓存合约符号
    const displaySymbol = useMemo(() => {
        if (!displayData?.symbol) return ''
        return displayData.type === 1 ? displayData.symbol + '.M-USD' : displayData.symbol
    }, [displayData?.symbol, displayData?.type])

    // 缓存价格
    const priceDisplay = useMemo(() => {
        if (!displayData?.price) return '$0.00'
        return '$' + (Math.floor(Number(displayData.price) * 100) / 100).toFixed(2)
    }, [displayData?.price])

    // 缓存涨跌幅
    const changeDisplay = useMemo(() => {
        const diffValue = displayData?.diffValue || 0
        const upDownsScope = displayData?.upDownsScope || '0.00'
        const prefix = diffValue > 0 ? '+$' : '-$'
        const value = Number(Math.abs(diffValue)).toFixed(2)
        return `${prefix}${value} (${upDownsScope}%)`
    }, [displayData?.diffValue, displayData?.upDownsScope])

    if (loading || !displayData) {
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
        <View className="">
            <HStack className="items-center justify-between pt-4 pb-4">
                <View>
                    <View className="flex-row items-center justify-between w-full">
                        <Pressable onPress={onPressOpen}>
                            <View className="flex-row items-center gap-[4px]">
                                <Text className="text-[20px] font-bold text-[--color-text]">
                                    {displaySymbol}
                                </Text>
                                <View className="pb-[2px] pt-[1px] px-[4px] bg-[--color-background-primary100] rounded-[4px]">
                                    <Text className="text-[--color-text-primary] text-center text-[12px] font-[400]">
                                        {t('trade_pricelist_subtab_perpetual')}
                                    </Text>
                                </View>
                                <Icon size={16} color="--color-text" icon="&#xe638;" />
                            </View>
                        </Pressable>
                        <View className="flex-row items-center gap-[16px]">
                            <TouchableOpacity hitSlop={40} onPress={handleToggleFavorite}>
                                {isCollection ? (
                                    <Text className="iconfont text-[--color-text-warning] text-[22px]">
                                        &#xe604;
                                    </Text>
                                ) : (
                                    <Text className="iconfont text-[--color-text] text-[22px]">
                                        &#xe603;
                                    </Text>
                                )}
                            </TouchableOpacity>
                            {isShow && (
                                <>
                                    <TouchableOpacity
                                        onPress={() => previewContractAssetsRef?.current?.open()}
                                    >
                                        <Icon size={22} color="--color-text" icon="&#xe670;" />
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        onPress={() => {
                                            navigation.navigate('ContractDetails', {
                                                currentContract: displayData,
                                            })
                                        }}
                                    >
                                        <Text className="iconfont text-[--color-text] text-[22px]">
                                            &#xe671;
                                        </Text>
                                    </TouchableOpacity>
                                </>
                            )}
                        </View>
                    </View>

                    <View className="flex-row items-center gap-[4px]">
                        <Text className="text-[--color-text] text-[14px]">{priceDisplay}</Text>
                        <Text
                            className={`text-[${displayData?.diffValue > 0 ? '--color-text-up' : '--color-text-down'}] text-[12px]`}
                        >
                            {changeDisplay}
                        </Text>
                    </View>
                </View>
            </HStack>

            {isShow && userConfig && (
                <HStack className="items-center justify-between w-full gap-3">
                    <View className="flex-row items-center gap-2" style={{ width: '65%' }}>
                        <TouchableOpacity
                            onPress={() => switchMarginRef?.current?.open()}
                            style={{ width: '60%' }}
                            className="flex-row items-center justify-between h-[36px] rounded-[8px] bg-[--color-background-primary100] py-2.5 px-4"
                        >
                            <Text className="text-[14px] text-[--color-text] font-[500]">
                                {userConfig?.marginMode === 1
                                    ? t('trade_charts_subtitle_riskreward_crossposition')
                                    : t('trade_charts_subtitle_riskreward_isoposition')}
                            </Text>
                            <Icon size={16} color="--color-text" icon="&#xe638;" />
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => leverageRef?.current?.open()}
                            style={{ width: '40%' }}
                            className="flex-row items-center justify-between h-[36px] rounded-[8px] bg-[--color-background-primary100] py-2.5 px-4"
                        >
                            <Text className="text-[14px] text-[--color-text] font-[500]">
                                {userConfig?.leverage || 1}X
                            </Text>
                            <Icon size={16} color="--color-text" icon="&#xe638;" />
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                        onPress={() => moneyRateRef?.current?.open()}
                        className="flex-col items-end flex-1 flex-nowrap"
                    >
                        <Text className="text-[--color-text-subtle] border-b border-dashed border-[--color-background-primary100] text-[12px] whitespace-nowrap">
                            {t('stonks_funding_rate') + '/' + t('stonks_coundown')}
                        </Text>
                        <Text className="text-[--color-text] text-[12px] font-[500] truncate ">
                            {(moneyRate?.fundingRate || 0) + '%'}/{hours}:{minutes}:{seconds}
                        </Text>
                    </TouchableOpacity>
                </HStack>
            )}
        </View>
    )
}

export default ContractHeader
