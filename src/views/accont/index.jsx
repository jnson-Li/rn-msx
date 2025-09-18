import { Text, TouchableOpacity, Image, View } from 'react-native'
import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { HStack, VStack } from '@/components/ui'
import Icon from '@/components/Icon'
import { get24hTradeInfo } from '@/api/overview'
import { formatNumber } from '@/utils/utils'
import CurrentHoldings from '@/views/stonks100-details/components/CurrentHoldings'
export default function AccountPage() {
    const { t } = useTranslation()
    const userInfo = useSelector((state) => state.user.userInfo)

    const [showBalance, setShowBalance] = useState(true)
    const [platformInfo, setPlatformInfo] = useState({
        amount: '0',
        fee: '0',
    })

    useEffect(() => {
        const fetchPlatformData = async () => {
            try {
                const response = await get24hTradeInfo()
                setPlatformInfo({
                    amount: formatNumber(response.data.amount, 2),
                    fee: formatNumber(response.data.fee, 2),
                })
            } catch (error) {
                console.error('Failed to fetch 24h trade info:', error)
            }
        }

        fetchPlatformData()
    }, [])

    const maskedEmail = userInfo?.email?.replace(/(.{4})(?=@)/, '****') || ''

    const toggleBalanceVisibility = () => setShowBalance(!showBalance)

    return (
        <VStack className="flex-1 px-4">
            <HStack className="items-center w-full gap-2 mt-4 mb-4">
                <Image
                    source={{
                        uri: `https://api.dicebear.com/9.x/identicon/png?seed=${userInfo?.email || 'default'}`,
                    }}
                    style={{
                        width: 25,
                        height: 25,
                    }}
                    contentFit="contain"
                />
                <Text className="text-[--color-text] text-[14px]">{maskedEmail}</Text>
            </HStack>

            <HStack className="items-center w-full gap-2 mb-2">
                <Text className="text-[--color-text-weak] font-medium text-[16px]">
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
                    {showBalance ? '****' : '$0'}
                </Text>
            </HStack>

            <VStack className="mt-4">
                <HStack className="flex-row items-center justify-between mb-2">
                    <View className="flex-1">
                        <Text className="text-[--color-text-subtle] text-[14px]">
                            平台成交量(24h)
                        </Text>
                    </View>
                    <View className="flex-1">
                        <Text className="text-[--color-text-subtle] text-[14px]">
                            平台手续费(24h)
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
            <CurrentHoldings />
        </VStack>
    )
}
