import { Text, TouchableOpacity, Image, View, Platform } from 'react-native'
import { useState, useEffect, useRef, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { HStack, VStack } from '@/components/ui'
import Icon from '@/components/Icon'
import { get24hTradeInfo } from '@/api/overview'
import { formatNumber } from '@/utils/utils'
import CurrentHoldings from '@/views/stonks100-details/components/CurrentHoldings'
import { queryUsStocksList, stockMyAcctPos } from '@/api/us-trade'
import { useIsFocused } from '@react-navigation/native'
import { setMyAcctPosList } from '@/store/slices/homeslices'
import { useSelector, useDispatch } from 'react-redux'
import { setShowBalance } from '@/store/slices/userslices'

export default function AccountPage() {
    const { t, i18n } = useTranslation()
    const isFocused = useIsFocused()
    const dispatch = useDispatch()

    const { userInfo, showBalance } = useSelector((state) => state.user)
    const timerAccectRef = useRef(null) // 定时器引用
    const [currentAmount, setCurrentAmount] = useState({
        nowAmtTotal: '0',
        pnlTotal: '0',
        pnlRate: '0',
    })

    const [platformInfo, setPlatformInfo] = useState({
        amount: '0',
        fee: '0',
    })

    const fetchPlatformData = async () => {
        try {
            const response = await get24hTradeInfo()
            console.log('24h trade info:', response.data)
            setPlatformInfo({
                amount: formatNumber(response.data.amount, 2),
                fee: formatNumber(response.data.fee, 2),
            })
        } catch (error) {
            console.error('Failed to fetch 24h trade info:', error)
        }
    }
    const maskedEmail = userInfo?.email?.replace(/(.{4})(?=@)/, '****') || ''

    const toggleBalanceVisibility = () => dispatch(setShowBalance(!showBalance))

    useEffect(() => {
        getStockMyAcctPos()
        fetchPlatformData()
        if (isFocused && !timerAccectRef.current) {
            timerAccectRef.current = setInterval(() => {
                getStockMyAcctPos()
            }, 10000)
        } else if (isFocused && timerAccectRef.current) {
            clearInterval(timerAccectRef.current)
            timerAccectRef.current = setInterval(() => {
                if (isMountedRef.current) {
                    getStockMyAcctPos()
                }
            }, 10000)
        } else if (!isFocused && timerAccectRef.current) {
            clearInterval(timerAccectRef.current)
            timerAccectRef.current = null
        }
        return () => {
            if (timerAccectRef.current) {
                clearInterval(timerAccectRef.current)
                timerAccectRef.current = null
            }
        }
    }, [isFocused])

    const getStockMyAcctPos = useCallback(async () => {
        const res = await stockMyAcctPos({
            symbol: '',
            userId: 1,
        })
        // console.log('[ 我的资产 ] >', res.data)

        if (res.extra.code == 0) {
            if (res.data.items == null) {
                dispatch(setMyAcctPosList([]))
            } else {
                dispatch(setMyAcctPosList(res.data.items))
            }
            if (res.data?.nowAmtTotal == currentAmount?.nowAmtTotal) {
                return
            }
            setCurrentAmount(res.data)
        }
    }, [setCurrentAmount])

    return (
        <View className="flex-1">
            <VStack className="w-full px-4">
                <HStack className="items-center w-full gap-2 mt-4 mb-4">
                    <Image
                        source={{
                            uri: `https://api.dicebear.com/9.x/identicon/png?seed=${userInfo?.email || 'default'}`,
                        }}
                        style={{
                            width: 46,
                            height: 46,
                            borderRadius: 24,
                        }}
                        contentFit="contain"
                    />
                    <Text className="text-[--color-text] text-[14px]">{maskedEmail}</Text>
                </HStack>

                <HStack className="items-center w-full gap-2 mb-2">
                    <Text
                        className="text-[--color-text-weak] font-medium"
                        style={{
                            textAlign: 'center',
                            includeFontPadding: false,
                            height: Platform.OS === 'android' && i18n.language != 'en' ? 20 : 18,
                            textAlignVertical: 'bottom',
                            fontSize: 16,
                        }}
                    >
                        {t('stonks_stock_account_balance')}
                    </Text>
                    <TouchableOpacity onPress={toggleBalanceVisibility}>
                        <Icon
                            size={20}
                            className="text-[--color-text-weak]"
                            icon={showBalance ? '\ue679' : '\ue67a'}
                        />
                    </TouchableOpacity>
                </HStack>

                <HStack className="w-full my-2">
                    <Text className="text-[--color-text] text-[32px] font-semibold">
                        {showBalance ? '****' : '$' + currentAmount?.nowAmtTotal}
                    </Text>
                </HStack>

                <VStack className="mt-4">
                    <HStack className="flex-row justify-between mb-2">
                        <View className="flex-1">
                            <Text className="text-[--color-text-subtle] text-[14px]">
                                {t('stonks_platform_trading_volume24')}
                            </Text>
                        </View>
                        <View className="flex-1">
                            <Text className="text-[--color-text-subtle] text-[14px]">
                                {t('stonks_platform_fees24')}
                            </Text>
                        </View>
                    </HStack>

                    <HStack className="flex-row items-center justify-between">
                        <View className="flex-1">
                            <Text className="text-[--color-text] text-[16px] font-bold py-2">
                                {platformInfo.amount}
                            </Text>
                        </View>
                        <View className="flex-1">
                            <Text className="text-[--color-text] text-[16px] font-bold py-2">
                                {platformInfo.fee}
                            </Text>
                        </View>
                    </HStack>
                </VStack>
            </VStack>
            <CurrentHoldings />
        </View>
    )
}
