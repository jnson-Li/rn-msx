// import TableCustom from '@/components/TableCustom'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { formatNumber } from '@/utils/utils.js'
import { stockhomeStockEvent } from '@/api/us-trade.js'
import { truncateDecimalTrimZero } from '@/utils/utils.js'
import { View, Text, TouchableOpacity, FlatList } from 'react-native'
import { useState, useRef, useEffect, useContext } from 'react'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import { Image } from 'expo-image'
import frameLightPic from '@/assets/images/frame-light.png'
import frameDarkPic from '@/assets/images/frame-dark.png'
export default function DividendDistribution({ navigation }) {
    const { t, i18n } = useTranslation()
    // const { isMobile } = useSelector((state) => state.index)
    const [tableList, setTableList] = useState([])
    const [loading, setLoading] = useState(false)
    const theme = useSelector((state) => state.user.theme)

    const getStockEvent = async () => {
        setLoading(true)
        const res = await stockhomeStockEvent()
        console.log('[ 股票分红 ] >', res.data[0])
        if (res.extra.code == 0) {
            setTableList(res.data)
        }
        setLoading(false)
    }
    useEffect(() => {
        getStockEvent()
    }, [])

    const handleRowClick = (record) => {
        console.log('handleRowClick', record)
        navigation.navigate('Stonks100Details', { symbol: record.ticker })
    }

    return (
        <View>
            {tableList.length > 0 ? (
                <FlatList
                    data={tableList}
                    renderItem={({ item, index }) => (
                        <TouchableOpacity
                            onPress={() => handleRowClick(item)}
                            className="flex-col p-[16px] mt-4 border border-[--color-background-primary100] rounded-[16px] w-full"
                        >
                            <HStack className="items-center gap-[8px] pr-4 ">
                                <Image
                                    source={item.logo}
                                    style={{
                                        width: 32,
                                        height: 32,
                                        borderRadius: 16,
                                    }}
                                    contentFit="contain"
                                    transition={1000}
                                    cachePolicy={'disk'}
                                />
                                <Text className="text-[14px] text-[--color-text] w-11/12 ">
                                    {item.name}
                                </Text>
                            </HStack>
                            <HStack className="items-center justify-between mt-2 ">
                                <Text className="text-[12px] text-[--color-text-subtle]">
                                    {t('stonks_code')}.M
                                </Text>
                                <Text className="text-[12px] text-[--color-text-subtle]">
                                    {t('stonks_dividend_per_share')} / {t('stonks_split_ratio')}
                                </Text>
                            </HStack>

                            <HStack className="flex items-center justify-between mt-2">
                                <Text className="text-[16px] text-[--color-text]">
                                    {item.ticker}.M
                                </Text>
                                <Text className="text-[--color-text-up] text-[16px]">
                                    {item.cash_amount} /{' '}
                                    {truncateDecimalTrimZero(item.split_rate * 100, 2) == 0
                                        ? '--%'
                                        : `${truncateDecimalTrimZero(item.split_rate * 100, 2)}%`}
                                </Text>
                            </HStack>

                            <HStack className="items-center justify-between mt-2 ">
                                <Text className="text-[--color-text-subtle] text-[12px]">
                                    {t('stonks_my_position')}
                                </Text>
                                <Text className="text-[--color-text-subtle] text-[12px]">
                                    {t('swaptrade_token_detail_label_pnl')}
                                </Text>
                            </HStack>

                            <HStack className="items-center justify-between mt-2">
                                <Text className="text-[--color-text-subtle] text-[14px]">
                                    {item.balance}
                                </Text>
                                <Text className="text-[--color-text-up] text-[14px]">
                                    +${item.total_amount}
                                </Text>
                            </HStack>

                            <HStack className="items-center justify-between mt-2 ">
                                <Text className="text-[--color-text-subtle] text-[12px]">
                                    {t('stonks_record_date')}
                                </Text>
                                <Text className="text-[--color-text-subtle] text-[12px]">
                                    {t('stonks_execution_date')}
                                </Text>
                            </HStack>

                            <HStack className="items-center justify-between mt-2 ">
                                <Text className="text-[--color-text] text-[14px]">
                                    {item.ex_dividend_date}
                                </Text>
                                <Text className="text-[14px] text-[--color-text]">
                                    {item.pay_date}
                                </Text>
                            </HStack>
                        </TouchableOpacity>
                    )}
                    keyExtractor={(item, index) => index.toString()}
                    showsVerticalScrollIndicator={false}
                    refreshing={loading}
                    onRefresh={() => {
                        getStockEvent()
                    }}
                />
            ) : (
                <View className="flex-col items-center justify-center">
                    <Image
                        source={theme == 'light' ? frameLightPic : frameDarkPic}
                        style={{
                            width: 150,
                            height: 150,
                        }}
                        contentFit="contain"
                    />
                    <Text className="text-[16px] font-medium text-center text-[--color-text]">
                        {t('colisting_list_text_nodata')}
                    </Text>
                </View>
            )}
        </View>
    )
}
