import { Text, View, Box, Image, Modal, Pressable } from 'react-native'
import { useState, useRef, useEffect } from 'react'
import { useNavigation } from '@react-navigation/native'
import { HStack, VStack, Input, InputField, Button } from '@/components/ui'
import TopTabs from '@/components/Toptabs'
import Icon from '@/components/Icon'
import { useTranslation } from 'react-i18next'
import { Get } from '@/api/request'
import { useSelector, useDispatch } from 'react-redux'
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { t } from 'i18next'
import TokenHoldingList from '@/views/accont/components/TokenHoldingList'
import TradeHistory from '@/views/accont/components/TradeHistory'

export default function AccontPage() {
    const { t, i18n } = useTranslation()
    const theme = useSelector((state) => state.user.theme)
    const navigation = useNavigation()
    const [tokenHoldingList, setTokenHoldingList] = useState([])
    const [tradeHistory, setTradeHistory] = useState([])

    useEffect(() => {
        fetchData()
    }, [])

    const fetchData = async () => {
        try {
            const wallet = 'Cct7WYk9cfCbE7qmmpdtN4vfhqgWDvfhSUhyxF4enG6w'
            const tokenholdingRes = await Get(`/api/v1/wallet/balance/${wallet}`)

            console.log('TokenHoldingList:', tokenholdingRes)

            if (tokenholdingRes?.data?.tokenList) {
                setTokenHoldingList(tokenholdingRes.data.tokenList)
            }
        } catch (error) {
            console.log('获取资产数据失败:', error)
        }
    }

    return (
        <SafeAreaView style={{ flex: 1 }} className="bg-[--bg-color] text-[--color-text] px-4">
            <TopTabs
                tabs={[t('account_overview'), t('account_crypto'), t('dela_stonks100')]}
                onChange={(index) => console.log('切换到：', index)}
                className="w-full"
                shouldAnimate={true}
            >
                {/* 跨链桥 Tab 内容 */}
                <VStack px={4} mb={2} space={2} style={{ flex: 1 }}>
                    <HStack className="items-center w-full gap-2 mt-4 mb-2">
                        <Image
                            source={require('@/assets/images/wallet.png')}
                            className="w-6 h-6 mr-1"
                            resizeMode="contain"
                        />
                        <Text className="text-[--color-text] text-[14px]">钱包Ash..G5 </Text>
                        <Icon size={18} className=" text-[--color-text]" icon="&#xe624;" />
                    </HStack>
                    <View>
                        <Text className="text-[--color-text-subtle] text-[12px] pt-[10px]">
                            {t('account_balance')}
                        </Text>
                    </View>
                    <View>
                        <Text className="text-[--color-text] text-[24px] font-bold pt-[10px]">
                            $129.12
                        </Text>
                    </View>
                    <HStack className="items-center justify-between w-full mt-6">
                        <VStack>
                            <Text className="text-[--color-text-subtle] text-[14px]">
                                {t('account_stonksbalance')}
                            </Text>
                            <Text className="text-[--color-text] text-[20px] font-bold pt-[20px]">
                                22752.867732
                            </Text>
                        </VStack>
                        <HStack>
                            <Button
                                className="bg-[--color-background-w] rounded-full px-4 py-0 flex-row items-center space-x-1 mr-2"
                                onPress={() => navigation.navigate('ReceivePage')}
                            >
                                <Text className="text-[--color-text-high] text-sm font-bold">
                                    {t('account_receive')}
                                </Text>
                                <Ionicons
                                    name="server-outline"
                                    size={16}
                                    color={theme === 'light' ? '#fff' : '#000'}
                                />
                            </Button>

                            <Button
                                className="bg-[--color-background] border border-[--color-background-w] rounded-full px-4 py-0 flex-row items-center space-x-1"
                                onPress={() => navigation.navigate('SendPage')}
                            >
                                <Text className="text-[--color-text] text-sm font-bold">
                                    {t('account_send')}
                                </Text>
                            </Button>
                        </HStack>
                    </HStack>
                    <TopTabs
                        className="mt-6 border-b border-gray-200"
                        tabs={[t('account_investment'), t('account_history')]}
                        shouldAnimate={true}
                    >
                        <View style={{ flex: 1 }}>
                            <TokenHoldingList data={tokenHoldingList} />
                        </View>
                        <View style={{ flex: 1 }}>
                            <TradeHistory />
                        </View>
                    </TopTabs>
                </VStack>

                {/* 现货 Tab 内容 */}
                <View style={{ flex: 1 }}>
                    <Text>代币</Text>
                </View>

                {/* STONKS100 Tab 内容 */}
                <View style={{ flex: 1 }}>
                    <Text>STONKS100</Text>
                </View>
            </TopTabs>
        </SafeAreaView>
    )
}
