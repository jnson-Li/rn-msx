import { View, Text, TouchableOpacity, ScrollView } from 'react-native'
import { useState, useRef, useEffect } from 'react'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import TopTabs from '@/components/Toptabs'
import Icon from '@/components/Icon'
import { useTranslation } from 'react-i18next'
import ButtonTabs from '@/components/ButtonTabs'
import { useNavigation } from '@react-navigation/core'
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context'
import { Image } from 'expo-image'
import SkeletonLoading from 'expo-skeleton-loading'
import { formatNumber, addressAbbreviationOther } from '@/utils/utils.js'
import { stockTrade, stockMyAcctPos, queryUsStocksList, isTrade } from '@/api/us-trade.js'
import DismissKeyboard from '@/components/DismissKeyboard'
import SOL from '@/assets/images/chain-logo/SOL.png'
import ETH from '@/assets/images/chain-logo/ETH.png'
import USDT from '@/assets/images/chain-logo/USDT.png'
const Stonks100Details = ({ route }) => {
    const navigation = useNavigation()

    const detailInfo = route.params
    const { t, i18n } = useTranslation()
    const [legalTenderObj, setLegalTenderObj] = useState({}) // 法币对象
    const [priceType, setPriceType] = useState(0)

    console.log('[ detailInfo ] >', detailInfo)
    const tabs = [
        t('commonall_enterfield_btn_trade'),
        t('commonall_resultpage_title_details'),
        t('stonks_summary'),
        t('stonks_about'),
    ]

    const PriceLimitContent = () => {
        return (
            <View className="mt-[14px]">
                <Text className="text-[--color-text-subtle] text-[14px]">
                    {t('stonks_trading_target_price')}
                </Text>
                <HStack className="items-center justify-between mt-[10px]">
                    <Input
                        className=" w-[220px] h-16 border-0 bg-[transparent] "
                        variant="outline"
                        size="md"
                        isDisabled={false}
                        isInvalid={false}
                        isReadOnly={false}
                    >
                        <InputField
                            className="text-[--color-text-subtle] px-0 text-[24px] font-[600]"
                            placeholderTextColor="#afafaf"
                            placeholder="0.0"
                            keyboardType="numeric"
                        />
                    </Input>
                    <Text className="text-[--color-text] font-[600] text-[18px]">USD</Text>
                </HStack>
                <Text className="text-[--color-text-subtle]">$128</Text>
            </View>
        )
    }
    useEffect(() => {
        getStockMyAcctPos()
    }, [])
    const getStockMyAcctPos = async () => {
        const res = await stockMyAcctPos({
            symbol: '',
            userId: 1,
        })
        if (res.code == 0) {
            let noUsdt = true
            let noUsShares = true
            res.data.items &&
                res.data.items.map((item) => {
                    if (item.symbol == 'USD' || item.symbol == 'USDT') {
                        noUsdt = false
                        setLegalTenderObj(item)
                    }
                    if (item.symbol == usSharesObj.symbol) {
                        noUsShares = false
                        setUsSharesObj(item)
                    }
                })
            if (noUsdt) {
                setLegalTenderObj({
                    symbol: 'USDT',
                    tokenKey: 'USD',
                    balance: '0',
                    pnlAmt: '0',
                    pnlRatio: '0',
                    price: '1',
                    amtTotal: '0',
                    dayclose: '0',
                })
            }
            if (noUsShares) {
                setUsSharesObj((prevData) => ({
                    ...prevData,
                    balance: '0',
                    pnlAmt: '0',
                    amtTotal: '0',
                }))
            }

            // dispatch(setMyAcctPosList(res.data.items))
            // dispatch(
            //     setCurrentAmount({
            //         nowAmtTotal: res.data.nowAmtTotal,
            //         pnlRate: res.data.pnlRate,
            //         pnlTotal: res.data.pnlTotal,
            //     }),
            // )
        }
    }
    return (
        <SafeAreaView style={{ flex: 1 }} className="bg-[--bg-color] text-[--color-text] px-4">
            <DismissKeyboard>
                <ScrollView>
                    <HStack className="items-center justify-between mb-4">
                        <HStack className="items-center justify-between gap-1">
                            <View className="flex-row items-center justify-center rounded-[4] p-1 border border-[--color-text-subtle-weak] border-solid">
                                <Icon size={18} color="--color-text" icon="&#xe603;" />
                            </View>
                            {detailInfo.name && detailInfo.symbol ? (
                                <VStack className="items-start gap-2">
                                    <View className="flex-row items-center">
                                        <Text className="px-2 text-[--color-text-subtle]">
                                            {`${
                                                (i18n.language == 'zh'
                                                    ? detailInfo.name_zh
                                                    : detailInfo.name) + ' - MyStonks'
                                            }`}
                                        </Text>
                                        <Icon
                                            size={16}
                                            className="text-[--color-text-subtle]"
                                            icon="&#xe624;"
                                        />
                                    </View>
                                    <View className="flex-row items-center">
                                        <Text className="text-[20px] font-bold text-[--color-text] px-2">
                                            {`${detailInfo.symbol + '.M'}`}
                                        </Text>
                                    </View>
                                </VStack>
                            ) : (
                                <SkeletonLoading background={'#d9d9d9'} highlight={'#ffffff'}>
                                    <VStack className="items-start gap-2">
                                        <View className="w-28 h-3 bg-[--color-background-primary100] rounded"></View>
                                        <View className="w-20 h-4 bg-[--color-background-primary100] rounded"></View>
                                    </VStack>
                                </SkeletonLoading>
                            )}
                        </HStack>
                        <VStack className="items-end gap-2">
                            {detailInfo.price !== undefined ? (
                                <Text className="text-[--color-text] font-semibold text-[16px]">
                                    {'$' + detailInfo.price}
                                </Text>
                            ) : (
                                <SkeletonLoading background={'#d9d9d9'} highlight={'#ffffff'}>
                                    <View className="w-20 h-4 bg-[--color-background-primary100] rounded"></View>
                                </SkeletonLoading>
                            )}
                            {detailInfo.todaysChange !== undefined &&
                            detailInfo.todaysChangePerc !== undefined ? (
                                <Text
                                    className={`font-[500] ${
                                        detailInfo.todaysChange !== undefined &&
                                        detailInfo.todaysChange < 0
                                            ? 'text-[--color-text-down]'
                                            : 'text-[--color-text-up]'
                                    }`}
                                >
                                    {`${
                                        detailInfo.todaysChange < 0
                                            ? '-$' + formatNumber(Math.abs(detailInfo.todaysChange))
                                            : '$' + formatNumber(detailInfo.todaysChange)
                                    } (${formatNumber(detailInfo.todaysChangePerc, 2) + '%'})`}
                                </Text>
                            ) : (
                                <SkeletonLoading background={'#d9d9d9'} highlight={'#ffffff'}>
                                    <View className="w-16 h-4 bg-[--color-background-primary100] rounded"></View>
                                </SkeletonLoading>
                            )}
                        </VStack>
                    </HStack>
                    <TopTabs tabs={tabs}>
                        <VStack className="w-full rounded-2xl  border-[--color-border-line] border p-4">
                            <ButtonTabs
                                type="black"
                                options={[
                                    t('swaptrade_modal_dialog_option_market'),
                                    t('swaptrade_top_tab_limit'),
                                ]}
                                onChange={(index) => {
                                    setPriceType(index)
                                    console.log('[ 切换 ] >', index)
                                }}
                            />
                            <VStack className="w-full ">
                                <VStack className="px-4 py-8 mt-4 rounded-lg bg-[--color-background-primary50]">
                                    <HStack className="items-center justify-between w-full">
                                        <HStack className="relative items-center mb-8">
                                            <Text className="text-[--color-text-subtle] text-[14px]">
                                                {t('stonks_from')}
                                            </Text>
                                        </HStack>
                                        <HStack className="items-center gap-1">
                                            <Icon
                                                size={16}
                                                className=" text-[--color-text-subtle]"
                                                icon="&#xe610;"
                                            />
                                            <Text className="text-[--color-text-subtle] text-[14px]">
                                                {legalTenderObj?.useBalance || 0.0}
                                            </Text>
                                            <Text className="text-[--sys-tertiary-tertiary-500] text-[14px]">
                                                {t('commonall_enterfield_btn_max')}
                                            </Text>
                                        </HStack>
                                    </HStack>
                                    <HStack className="items-center justify-between w-full">
                                        <HStack className="items-center">
                                            <Image
                                                source={USDT}
                                                style={{
                                                    marginLeft: 5,
                                                    marginRight: 3,
                                                    width: 32,
                                                    height: 32,
                                                    borderRadius: 20,
                                                }}
                                                contentFit="contain"
                                            />
                                            <Text className="text-[--color-text] text-[20px] font-semibold">
                                                USD
                                            </Text>
                                            <Icon
                                                size={22}
                                                className=" text-[--color-text]"
                                                icon="&#xe62a;"
                                            />
                                        </HStack>
                                        <Input
                                            className=" w-[220px] h-16 border-0 bg-[transparent] "
                                            variant="outline"
                                            size="md"
                                            isDisabled={false}
                                            isInvalid={false}
                                            isReadOnly={false}
                                        >
                                            <InputField
                                                className="text-[--color-text-subtle] px-0 text-[24px] font-[600]"
                                                placeholderTextColor="#afafaf"
                                                placeholder="0.0"
                                                keyboardType="numeric"
                                                textAlign="right"
                                            />
                                        </Input>
                                    </HStack>
                                    {priceType == 1 ? <PriceLimitContent /> : ''}

                                    <TouchableOpacity
                                        style={{
                                            transform: [{ translateX: -9 }, { translateY: -9 }],
                                            position: 'absolute',
                                            bottom: -30,
                                            left: '50%',
                                            zIndex: 2,
                                        }}
                                        className="w-9 h-9 bg-[--bg-color] rounded-full items-center justify-center"
                                        onPress={() => console.log('[ 111] >', 222)}
                                    >
                                        <Icon
                                            size={18}
                                            className=" text-[--color-text]"
                                            icon="&#xe656;"
                                        />
                                    </TouchableOpacity>
                                </VStack>
                                <VStack className=" px-4 py-8  mt-4 rounded-lg bg-[--color-background-primary50]">
                                    <HStack className="items-center justify-between w-full">
                                        <HStack className="relative items-center mb-8">
                                            <Text className="text-[--color-text-subtle] text-[14px]">
                                                {t('stonks_to')}
                                            </Text>
                                        </HStack>
                                    </HStack>

                                    <HStack className="items-center justify-between w-full">
                                        <HStack className="items-center">
                                            <Image
                                                source={ETH}
                                                style={{
                                                    marginLeft: 5,
                                                    marginRight: 3,
                                                    width: 32,
                                                    height: 32,
                                                    borderRadius: 20,
                                                }}
                                                contentFit="contain"
                                            />
                                            <Text className="text-[--color-text] text-[16px] font-semibold">
                                                ETH
                                            </Text>
                                            <Icon
                                                size={22}
                                                className=" text-[--color-text]"
                                                icon="&#xe62a;"
                                            />
                                        </HStack>
                                        <Input
                                            className=" w-[220px] h-16 border-0 bg-[transparent] "
                                            variant="outline"
                                            size="md"
                                            isDisabled={false}
                                            isInvalid={false}
                                            isReadOnly={false}
                                        >
                                            <InputField
                                                className="text-[--color-text-subtle] px-0 text-[24px] font-[600]"
                                                placeholderTextColor="#afafaf"
                                                placeholder="0.0"
                                                keyboardType="numeric"
                                                textAlign="right"
                                            />
                                        </Input>
                                    </HStack>
                                </VStack>
                            </VStack>
                            <TouchableOpacity
                                className="w-full h-14 rounded-full my-4 px-4 bg-[--color-text] items-center justify-center"
                                onPress={() => {}}
                            >
                                <Text className="text-[--color-text-high] text-lg">
                                    买入 AAPL.d
                                </Text>
                            </TouchableOpacity>
                        </VStack>
                        <Text className="text-[--color-text] text-[16px]">123</Text>
                    </TopTabs>
                </ScrollView>
            </DismissKeyboard>
        </SafeAreaView>
    )
}

export default Stonks100Details
