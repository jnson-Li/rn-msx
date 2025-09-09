import { View, Text, TouchableOpacity, Pressable } from 'react-native'
import { HStack, VStack } from '@/components/ui'
import Icon from '@/components/Icon'
import { useSelector, useDispatch } from 'react-redux'
import { useEffect, useState, useCallback, useRef, useMemo, use } from 'react'
import navigation from '@/navigation/navigation'
import {
    getContractFundingRate,
    getStockContractUserConfig,
    favoriteAdd,
    favoriteDelete,
} from '@/api/contract'
import { useCountDown } from '@/hooks/useCountDown'
import { setContractPublicInfo, setContractUserConfig, updateCurrentContractFields } from '@/store/slices/contractslices'
import { useTranslation } from 'react-i18next'
import { useToast } from '@/hooks/useToast.jsx'
import SkeletonLoading from 'expo-skeleton-loading'
import { useWebSocket } from '@/hooks/useWebSocket'
import pubsub from '@/utils/pubsub'
// import { useIsFocused } from '@react-navigation/native'
export default function ContractHeader({
    onPressOpen,
    previewContractAssetsRef,
    moneyRateRef,
    switchMarginRef,
    leverageRef,
    isFocused,
    isShow = true
}) {
    const currentContract = useSelector((state) => state.contract.currentContract)
    const contractUserConfig = useSelector((state) => state.contract.contractUserConfig)
    const contractPublicInfo = useSelector((state) => state.contract.contractPublicInfo)
    const [currentPageContract, setCurrentPageContract] = useState(currentContract)
    const [resolution, setResolution] = useState('15m')
    const [isCollection, setIsCollection] = useState(false)
    const [moneyRate, setMoneyRate] = useState({})
    const { hours, minutes, seconds } = useCountDown(moneyRate?.fundingTime || 0, true)
    const { t } = useTranslation()
    const dispatch = useDispatch()
    const toast = useToast()
    // const isFocused = useIsFocused()
    // const { isConnected, messages, send, connect, disconnect } = useWebSocket({
    //     onMessage: (message) => {
    //         pubsub.emit('pushKline', message)
    //         const { change, change_prec, close } = message
    //         if (change !== undefined && change_prec !== undefined) {
    //             dispatch(updateCurrentContractFields({
    //                 price: close,
    //                 diffValue: change,
    //                 upDownsScope: change_prec
    //             }))
    //         }
    //     },
    //     onError: (error) => {
    //         console.error('WebSocket error:', error)
    //     },
    //     autoReconnect: true,
    //     reconnectInterval: 10000,
    // })
    const currentSubscriptionRef = useRef(null); // 跟踪当前订阅

    const refreshMoneyRate = useCallback(() => {
        if (!currentContract?.symbol) return

        setCurrentPageContract(currentContract)
        getContractFundingRate({
            coType: currentContract?.type,
            symbol: String(currentContract?.symbol).replace('.M-USD', ''),
        }).then((res) => {
            setMoneyRate(res.data)
        })
    }, [currentContract?.symbol, currentContract?.type])

    useEffect(() => {
        pubsub.on('onSubscribeStart', ({ resolution }) => {
            setResolution(resolution)
        })
    }, [])

    // 初始化请求
    useEffect(() => {
        if (!isFocused) return
        refreshMoneyRate()
    }, [refreshMoneyRate, isFocused])

    // 监听倒计时结束
    useEffect(() => {
        const isZero = (value) => value === 0 || value === '0' || value === '00'
        if (isZero(hours) && isZero(minutes) && isZero(seconds)) {
            refreshMoneyRate()
        }
    }, [hours, minutes, seconds, refreshMoneyRate, moneyRate?.fundingTime])

    useEffect(() => {
        if (!currentContract?.symbol) return
        getStockContractUserConfig({
            coType: currentContract?.type,
            // marginMode: contractUserConfig?.marginMode || 1,  // 不要传这个字段了
            symbol: String(currentContract?.symbol).replace('.M-USD', ''),
        }).then((res) => {     
            dispatch(setContractUserConfig(res.data))
        })
    }, [currentContract?.symbol, contractUserConfig?.marginMode, currentContract?.type])

    useEffect(() => {
        console.log('currentContract?.is_favorite', currentContract?.is_favorite);
        
        setIsCollection(currentContract?.is_favorite == 0 ? false : true) // 1 收藏  0 未收藏
    }, [currentContract?.is_favorite])

    useEffect(() => {
        dispatch(
            setContractPublicInfo({
                ...contractPublicInfo,
                fundingRate: moneyRate.fundingRate,
            }),
        )
    }, [moneyRate])

    // 只在当前页面活跃的时候进行连接
    // useEffect(() => {
    //     console.log("是否连接", isFocused);
    //     if (!isFocused) return

    //     if (!isConnected) {
    //         connect()
    //     }
    //     return () => {
    //         if (isConnected) {
    //             disconnect()
    //             pubsub.removeAllListeners('pushKline')
    //             pubsub.removeAllListeners('onSubscribeStart')
    //         }

    //     }
    // }, [isConnected, isFocused])

    // const handleSendSubscribe = (subscriptionKey) => {
    //     console.log('[ 订阅 ] >', 'subscribe', subscriptionKey)
    //     if (isConnected) {
    //         send({
    //             action: 'subscribe',
    //             symbol: subscriptionKey,
    //             marklist: [],
    //         })
    //     }
    //     currentSubscriptionRef.current = subscriptionKey
    // }

    // const handleSendUnsubscribe = (subscriptionKey) => {
    //     console.log('[ 取消订阅 ] >', 'unsubscribe', subscriptionKey)
    //     if (isConnected) {
    //         send({
    //             action: 'unsubscribe',
    //             symbol: subscriptionKey,
    //         })
    //     }
    // }

    // useEffect(() => {
    //     console.log("是否运行", resolution);

    //     if (!currentContract?.symbol || !isConnected) {
    //         return
    //     }
    //     const symbol = String(currentContract?.symbol).replace('.M-USD', '')
    //     const subscriptionKey = `${currentContract?.type}_${symbol}_${resolution}`

    //     // 取消之前的订阅（如果存在）
    //     if (currentSubscriptionRef.current) {
    //         handleSendUnsubscribe(currentSubscriptionRef.current)
    //     }
    //     handleSendSubscribe(subscriptionKey)

    // }, [currentContract?.symbol, isConnected, resolution, currentContract?.type])

    const handleAddFavoriteOrCancel = useCallback(() => {
        if (isCollection) {
            favoriteDelete({
                symbol: String(currentContract?.symbol).replace('.M-USD', ''),
                type: currentContract?.type == 3 ? 3 : 2,
            }).then((res) => {
                toast.show({
                    message: '取消收藏',
                    type: 'success',
                    duration: 2000,
                    position: 'top',
                    offset: -80,
                })
                setIsCollection(false)
            })
        } else {
            favoriteAdd({
                symbol: String(currentContract?.symbol).replace('.M-USD', ''),
                type: currentContract?.type == 3 ? 3 : 2,
            }).then((res) => {
                toast.show({
                    message: '添加收藏地址',
                    type: 'success',
                    duration: 2000,
                    position: 'top',
                    offset: -80,
                })
                setIsCollection(true)
            })
        }
    }, [currentContract?.type, isCollection, currentContract?.symbol, toast])

    return (
        <View className="">
            <HStack className="items-center justify-between pt-4 pb-4">
                {currentContract &&
                    typeof currentContract === 'object' &&
                    Object.keys(currentContract).length === 0 ? (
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
                ) : (
                    <View>
                        <View className="flex-row items-center justify-between w-full">
                            <Pressable onPress={onPressOpen}>
                                <View className="flex-row items-center gap-[4px]">
                                    <Text className="text-[20px] font-bold text-[--color-text]">
                                        {currentContract.type === 1 ? currentContract?.symbol + '.M-USD' : currentContract?.symbol}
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
                                <TouchableOpacity hitSlop={40} onPress={() => handleAddFavoriteOrCancel()}>
                                    {
                                        isCollection ? (    
                                            <Text className="iconfont text-[--color-text-warning] text-[22px]">
                                                &#xe604;
                                            </Text>
                                        ) : (
                                            <Text className="iconfont text-[--color-text] text-[22px]">
                                                &#xe603;
                                            </Text>
                                        )
                                    }
                                </TouchableOpacity>
                                {isShow && (
                                    <>
                                        <TouchableOpacity
                                            onPress={() => previewContractAssetsRef.current?.open()}
                                        >
                                            <Icon size={22} color="--color-text" icon="&#xe670;" />
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            onPress={() => {
                                                navigation.navigate('ContractDetails', {
                                                    currentContract: currentContract,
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
                            {/* <Text className="text-[--color-text]">{currentContract?.name} + 111</Text> */}
                            <Text className="text-[--color-text] text-[14px]">
                                {'$' + (Math.floor(Number(currentContract?.price) * 100) / 100).toFixed(2)}
                            </Text>
                            <Text
                                className={`text-[${currentContract?.diffValue > 0 ? '--color-text-up' : '--color-text-down'}] text-[12px]`}
                            >
                                {currentContract?.diffValue > 0
                                    ? '+$' +
                                    Number(Math.abs(currentContract?.diffValue || 0)).toFixed(2)
                                    : '-$' +
                                    Number(Math.abs(currentContract?.diffValue || 0)).toFixed(
                                        2,
                                    )}{' '}
                                {`(${currentContract?.upDownsScope}%)`}
                            </Text>
                            {/* <TouchableOpacity onPress={() => useCopyToClipboard(currentContract?.name)}>
                            <Icon size={16} color="--color-text" icon="&#xe624;" />
                        </TouchableOpacity> */}
                        </View>
                    </View>
                )}
            </HStack>
            {isShow && (
                <HStack className="items-center justify-between w-full gap-3">
                    <View className="flex-row items-center gap-2" style={{ width: '65%' }}>
                        <TouchableOpacity
                            onPress={() => switchMarginRef.current?.open()}
                            style={{ width: '60%' }}
                            className="flex-row items-center justify-between h-[36px] rounded-[8px] bg-[--color-background-primary100] py-2.5 px-4"
                        >
                            <Text className="text-[14px] text-[--color-text] font-[500]">
                                {contractUserConfig?.marginMode === 1
                                    ? t('trade_charts_subtitle_riskreward_crossposition')
                                    : t('trade_charts_subtitle_riskreward_isoposition')}
                            </Text>
                            <Icon size={16} color="--color-text" icon="&#xe638;" />
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => leverageRef.current?.open()}
                            style={{ width: '40%' }}
                            className="flex-row items-center justify-between h-[36px] rounded-[8px] bg-[--color-background-primary100] py-2.5 px-4"
                        >
                            <Text className="text-[14px] text-[--color-text] font-[500]">
                                {contractUserConfig?.leverage || 1}X
                            </Text>
                            <Icon size={16} color="--color-text" icon="&#xe638;" />
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                        onPress={() => moneyRateRef.current?.open()}
                        className="flex-col items-end flex-1 flex-nowrap"
                    >
                        <Text className="text-[--color-text-subtle] border-b border-dashed border-[--color-background-primary100] text-[12px] whitespace-nowrap">
                            {t('stonks_funding_rate') + '/' + t('stonks_coundown')}
                        </Text>
                        <Text className="text-[--color-text] text-[12px] font-[500] truncate ">
                            {moneyRate?.fundingRate || 0 + '%'}/{hours}:{minutes}:{seconds}
                        </Text>
                    </TouchableOpacity>
                </HStack>
            )
            }
        </View>
    )
}
