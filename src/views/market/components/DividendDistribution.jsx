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
        // if (type == 'DividendDistribution') {
        getStockEvent()
        // }
    }, [])
    // const columns = [
    //     {
    //         title: `${t('stonks_asset')}`,
    //         dataIndex: 'name',
    //         key: 'name',
    //         minWidth: 180,
    //         render: (value, record, index) => {
    //             return (
    //                 <div className="flex items-center gap-[8px]">
    //                     <img
    //                         className="w-[28px] h-[28px] rounded-full"
    //                         src={record.logo}
    //                         alt=""
    //                         onError={(e) => {
    //                             e.target.onerror = null // 防止死循环

    //                             const parent = e.target.parentNode // 获取父节点
    //                             if (parent) {
    //                                 const placeholder = document.createElement('div') // 创建一个 div 元素
    //                                 placeholder.className =
    //                                     'w-[22px] h-[22px] rounded-full flex items-center justify-center text-sm bg-[#000] text-[#fff] border border-[#fff]' // 设置样式
    //                                 placeholder.innerText = `${record.symbol
    //                                     .charAt(0)
    //                                     .toUpperCase()}` // 设置占位内容
    //                                 parent.replaceChild(placeholder, e.target) // 替换图片为占位元素
    //                             }
    //                         }}
    //                     />
    //                     <div className="font-[400] flex items-center gap-[8px]">
    //                         {record.ticker + ' - MyStonks'}
    //                     </div>
    //                 </div>
    //             )
    //         },
    //     },
    //     {
    //         title: `${t('stonks_code')}`,
    //         dataIndex: 'symbol',
    //         key: 'symbol',
    //         minWidth: 110,
    //         render: (value, record, index) => {
    //             return <div className="font-[400]">{record.ticker + '.M'}</div>
    //         },
    //     },
    //     {
    //         title: `${t('stonks_dividend_per_share')}`,
    //         dataIndex: 'price',
    //         key: 'price',
    //         minWidth: 110,
    //         render: (value, record, index) => <div>{record.cash_amount || '--'}</div>,
    //     },
    //     {
    //         title: `${t('stonks_split_ratio')}`,
    //         dataIndex: 'split_rate',
    //         key: 'split_rate',
    //         minWidth: 100,
    //         render: (value, record, index) => <div>{record.split_rate || '--'}</div>,
    //     },
    //     {
    //         title: `${t('stonks_record_date')}`,
    //         dataIndex: 'price',
    //         key: 'price',
    //         minWidth: 120,
    //         render: (value, record, index) => <div>{record.ex_dividend_date}</div>,
    //     },
    //     {
    //         title: `${t('stonks_execution_date')}`,
    //         dataIndex: 'price',
    //         key: 'price',
    //         minWidth: 120,
    //         render: (value, record, index) => <div>{record.pay_date}</div>,
    //     },
    //     {
    //         title: `${t('stonks_my_position')}`,
    //         dataIndex: 'price',
    //         key: 'price',
    //         minWidth: 100,
    //         render: (value, record, index) => <div>{record.balance}</div>,
    //     },
    //     {
    //         title: <div className="text-end">{t('swaptrade_token_detail_label_pnl')}</div>,
    //         dataIndex: 'price',
    //         key: 'price',
    //         minWidth: 90,
    //         render: (value, record, index) => (
    //             <div className="text-end pr-[6px]">{record.total_amount}</div>
    //         ),
    //     },
    // ]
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
                            width: 200,
                            height: 200,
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
