import { View, Text, Image, Pressable, ScrollView } from 'react-native'
import { useState, useRef, useEffect } from 'react'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import TopTabsWithSearch from '@/views/deal/components/Toptabswithsearch'
import CrossChainBridge from '@/views/cross-chain-bridge'
import TopTabs from '@/components/Toptabs'
import Icon from '@/components/Icon'
import { useSelector, useDispatch } from 'react-redux'
import { jsTheme } from '@/theme/jstheme'
import { useTranslation } from 'react-i18next'
import ButtonTabs from '@/components/ButtonTabs'
import SOL from '@/assets/images/chain-logo/SOL.png'
import { Ionicons } from '@expo/vector-icons'
import { useNavigation } from '@react-navigation/native'
import DividendList from '@/views/deal/components/DividendList'
import Stonks100List from '@/views/home/components/Stonks100List'

export default function DealPage() {
    const { t, i18n } = useTranslation()
    const tabs = [t('dela_cross_chain_bridge'), t('dela_spot'), t('dela_stonks100')]
    const navigation = useNavigation()
    const theme = useSelector((state) => state.user.theme)
    const getData = () => {
        queryUsStocksList({ page: 1, pageSize: 10 })
            .then((res) => {
                console.log('Stonks100Listhome', res.data.data)
                dispatch(setStonk100ListStore(res.data.data))
            })
            .catch((err) => {
                console.log('Stonks100ListError', err)
            })
    }

    return (
        <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
            <TopTabs
                tabs={tabs}
                // onChange={(index) => console.log('切换到：', index)}
                className="w-full px-4"
                initial={0}
            >
                <CrossChainBridge />
                <View className="flex-1 px-4">
                    <HStack className="items-center justify-between">
                        <HStack space="md" className="items-center justify-between">
                            <View>
                                <Icon size={24} color="--color-text" icon="&#xe605;" />
                            </View>
                            <View className="relative">
                                <Image
                                    source={require('@/assets/images/avatar.png')}
                                    className="w-12 h-12 rounded-full"
                                />
                                <Image
                                    source={SOL}
                                    className="absolute bottom-0 right-0 w-4 h-4"
                                    resizeMode="contain"
                                />
                            </View>
                            <View>
                                <View className="flex-row items-center">
                                    <Text className="text-[20px] font-bold text-[--color-text] px-2">
                                        TRUMP
                                    </Text>
                                    <Icon size={16} color="--color-text" icon="&#xe606;" />
                                </View>
                                <View className="flex-row items-center">
                                    <Text className="px-2 text-[--color-text]">
                                        6p6xgHyF...i2jfGiPN
                                    </Text>
                                    <Icon size={16} color="--color-text" icon="&#xe624;" />
                                </View>
                            </View>
                            <View className="flex-row items-center justify-center rounded-[4] p-1 border border-[--color-text-subtle-weak] border-solid">
                                <Icon size={20} color="--color-text" icon="&#xe603;" />
                            </View>
                        </HStack>
                        <VStack>
                            <Text className="text-[--color-text] text-[14px]">$16.19</Text>
                            <Text className="text-[--color-text-up] text-[12px]">+5.93%</Text>
                        </VStack>
                    </HStack>
                    <ButtonTabs options={['买入', '卖出']} onChange={(index) => {}} />
                    <HStack className="items-center py-3" space="md">
                        <Text className="text-[--color-text] text-[14px]">金额 (SOL)</Text>
                        <Icon size={16} color="--color-text" icon="&#xe638;" />
                    </HStack>
                    <HStack className="bg-[--color-background-primary100] p-2 py-2 rounded-[6]">
                        <Input
                            variant="outline"
                            size="md"
                            isDisabled={false}
                            isInvalid={false}
                            isReadOnly={false}
                            className="w-full border-0"
                        >
                            <InputField placeholderTextColor="#afafaf" placeholder="请输入数量" />
                        </Input>
                    </HStack>
                    <HStack className="justify-between py-3">
                        {[25, 25, 25, 25].map((item, index) => (
                            <View
                                key={index}
                                className="px-2 flex-row justify-center w-20 py-1 bg-[--color-background-primary100] rounded-[6]"
                            >
                                <Text className="text-[--color-text-weak] text-[14px]">
                                    {item}%
                                </Text>
                            </View>
                        ))}
                    </HStack>
                    <HStack className="justify-between py-3">
                        <Text className="text-[--color-text-subtle] text-[12px]">余额</Text>
                        <Text className="text-[--color-text] font-[500] text-[12px]">
                            1200.99 SOL
                        </Text>
                    </HStack>
                    <HStack className="py-3">
                        <Pressable className="bg-[--color-text-up] py-3 w-full px-3 items-center rounded-full">
                            <Text className="text-[--color-text-white]">买入 TRUMP</Text>
                        </Pressable>
                    </HStack>
                    <VStack className="py-3">
                        <HStack className="items-center justify-between py-4">
                            <Text className="text-[--color-text-subtle] text-[12px]">获得</Text>
                            <Text className="text-[--color-text] font-[500] text-[12px]">
                                1200.99 TRUMP
                            </Text>
                        </HStack>
                        <HStack className="items-center justify-between">
                            <Text className="text-[--color-text-subtle] text-[12px]">参考汇率</Text>
                            <HStack space="md">
                                <Text className="text-[--color-text] font-[500] text-[12px]">
                                    1 SOL ≈ 10.412196 TRUMP
                                </Text>
                                <Icon size={16} color="--color-text" icon="&#xe605;" />
                            </HStack>
                        </HStack>
                        <HStack className="items-center justify-between py-4">
                            <Text className="text-[--color-text-subtle] text-[12px]">
                                预估网络费用
                            </Text>
                            <Text className="text-[--color-text] font-[500] text-[12px]">
                                $0.00083
                            </Text>
                        </HStack>
                        <HStack className="items-center justify-between">
                            <HStack space="md" className="items-center">
                                <Text className="text-[--color-text-subtle] text-[12px]">滑点</Text>
                                <Icon size={14} color="--color-text" icon="&#xe627;" />
                            </HStack>
                            <HStack space="md">
                                <Text className="text-[--color-text] font-[500] text-[12px]">
                                    0.5%
                                </Text>
                                <Icon size={16} color="--color-text" icon="&#xe657;" />
                            </HStack>
                        </HStack>
                        <HStack className="items-center justify-between py-4">
                            <HStack space="md" className="items-center">
                                <Text className="text-[--color-text-subtle] text-[12px]">
                                    优先费
                                </Text>
                            </HStack>
                            <HStack space="md" className="items-center">
                                <View className="bg-[--color-background-primary100] rounded-[3]">
                                    <Text className="text-[--color-text-weak] px-2 py-1 text-[12px]">
                                        市价
                                    </Text>
                                </View>
                                <Text className="text-[--color-text] font-[500] text-[12px]">
                                    0.12192
                                </Text>
                                <Icon size={16} color="--color-text" icon="&#xe657;" />
                            </HStack>
                        </HStack>
                        <HStack className="items-center justify-between">
                            <HStack space="md" className="items-center">
                                <Text className="text-[--color-text-subtle] text-[12px]">
                                    服务费
                                </Text>
                                <Icon size={14} color="--color-text" icon="&#xe627;" />
                            </HStack>
                            <Text className="text-[--color-text] font-[500] text-[12px]">
                                $0.00
                            </Text>
                        </HStack>
                    </VStack>

                    <TopTabs
                        tabs={['当前委托', '历史交易', '我的仓位']}
                        // onChange={(index) => {}}
                        className="w-2/3"
                        topTabsText="text-[14px]"
                    >
                        <VStack>
                            <Text className="text-[--color-text] text-[14px] font-[500]">
                                我的余额
                            </Text>
                            <HStack className="items-center justify-between py-3">
                                <VStack space="md">
                                    <Text className="text-[--color-text] text-[20px] font-[500]">
                                        $0.00
                                    </Text>
                                    <Text className="text-[--color-text] text-[12px] font-[500]">
                                        总收益/回报率 +$6,797.16 (+91.91%)
                                    </Text>
                                </VStack>
                                <Icon size={16} color="--color-text" icon="&#xe606;" />
                            </HStack>
                        </VStack>

                        <Text>历史交易</Text>

                        <Text>我的仓位</Text>
                    </TopTabs>
                </View>

                <View className="flex-1 px-4">
                    <VStack px={4} mb={2} space={2} style={{ flex: 1 }}>
                        <View className="bg-[--color-background-primary50] px-4 py-3 rounded-xl">
                            <View>
                                <HStack className="items-center justify-between pt-[10px]">
                                    <Text className="text-[--color-text-subtle] text-[12px]">
                                        {t('trade_stonks_balance')}
                                    </Text>
                                    <Pressable
                                        onPress={() => console.log('account_stonks100_viewdetail')}
                                    >
                                        <HStack className="items-center space-x-1">
                                            <Text className="text-[--color-text-subtle] text-[12px]">
                                                {t('trade_stonks_viewdetail')}
                                            </Text>
                                            <Ionicons name="chevron-down" size={14} color="#999" />
                                        </HStack>
                                    </Pressable>
                                </HStack>
                            </View>
                            <HStack className="w-full justify-between items-start mt-2">
                                <VStack>
                                    <Text className="text-[--color-text] text-[30px] font-bold pt-[10px]">
                                        $2819.28
                                    </Text>
                                    <HStack className="gap-2 mt-2">
                                        <Text className="text-[#3B8356] text-[14px]">
                                            +$29.22 (2.19%)
                                        </Text>
                                        <Text className="text-[--color-text] text-[14px]">
                                            (24H)
                                        </Text>
                                    </HStack>
                                </VStack>
                                <HStack space={4} className="items-center mt-4">
                                    <VStack className="items-center justify-center">
                                        <Pressable
                                            className="w-[36px] h-[36px] mb-2 items-center justify-center rounded-full bg-[--color-background-primary100]"
                                            onPress={() => navigation.navigate('ReceivePage')}
                                        >
                                            <Icon
                                                size={25}
                                                className="text-[--color-text]"
                                                icon="&#xe666;"
                                            />
                                        </Pressable>
                                        <Text className="text-[--color-text] text-[12px]">
                                            {t('account_receive')}
                                        </Text>
                                    </VStack>
                                    <VStack className="items-center justify-center ml-6">
                                        <Pressable
                                            className="w-[36px] h-[36px] mb-2 items-center justify-center rounded-full bg-[--color-background-primary100]"
                                            onPress={() => navigation.navigate('SendPage')}
                                        >
                                            <Icon
                                                size={25}
                                                className="text-[--color-text]"
                                                icon="&#xe611;"
                                            />
                                        </Pressable>
                                        <Text className="text-[--color-text] text-[12px]">
                                            {t('account_send')}
                                        </Text>
                                    </VStack>
                                </HStack>
                            </HStack>
                        </View>
                        <TopTabsWithSearch
                            className="mt-6 border-b border-gray-200"
                            tabs={[
                                t('dela_stonks100'),
                                t('trade_stonks_favorite'),
                                t('trade_stonks_dividend'),
                            ]}
                            headerRight={
                                <Input
                                    className="w-[80px] border-0 mb-4 rounded-3xl bg-[--color-background-primary100] flex-row items-center px-2"
                                    variant="outline"
                                    size="md"
                                    isDisabled={false}
                                    isInvalid={false}
                                    isReadOnly={false}
                                >
                                    <Icon
                                        size={18}
                                        className="text-[--color-text]"
                                        icon="&#xe620;"
                                    />
                                    <InputField
                                        className="text-[--color-text-subtle]"
                                        placeholderTextColor={
                                            theme == 'dark'
                                                ? jsTheme.dark.colorTextSubtle
                                                : jsTheme.light.colorTextSubtle
                                        }
                                        placeholder={t('toptabs_search')}
                                    />
                                </Input>
                            }
                        >
                            <View>
                                <Stonks100List classPosition="right" />
                            </View>
                            <View>
                                <Text>收藏</Text>
                            </View>
                            <View style={{ flex: 1 }}>
                                <DividendList />
                            </View>
                        </TopTabsWithSearch>
                    </VStack>
                </View>
            </TopTabs>
        </ScrollView>
    )
}
