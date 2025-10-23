import { View, Text, TouchableOpacity, ScrollView } from 'react-native'
import { useState, useRef, useEffect, memo } from 'react'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import SkeletonLoading from 'expo-skeleton-loading'
import { formatNumber, addressAbbreviationOther, truncateDecimals } from '@/utils/utils.js'
import { queryUsStocksDetail } from '@/api/us-trade.js'
import { useTranslation } from 'react-i18next'
import { ethers } from 'ethers'
import * as Linking from 'expo-linking'

// ERC20代币的ABI，只包含我们需要的totalSupply函数
const ERC20_ABI = ['function totalSupply() view returns (uint256)']
const RenderSummaryContent = memo(({ symbol }) => {
    const { t, i18n } = useTranslation()
    const [baseTotalSupply, setBaseTotalSupply] = useState(0)

    const [detailInfo, setDetailInfo] = useState({})

    useEffect(() => {
        if (symbol) {
            getStockDetail()
        }
    }, [symbol, i18n.language])

    // console.log('[ USdetailInfo ] >', detailInfo, i18n.language)
    const getStockDetail = async () => {
        try {
            const res = await queryUsStocksDetail(symbol, { lang: i18n.language })
            if (res.extra.code == 0) {
                setDetailInfo(res.data)
            }
            // setBaseTotalSupply(await getBaseTotalSupply(res.data.contract))
        } catch (error) {
            console.error('Error fetching stock details:', error)
        } finally {
        }
    }

    const getBaseTotalSupply = async (contractAddress) => {
        try {
            // 连接到Base网络
            const provider = new ethers.JsonRpcProvider(
                'https://rpc.ankr.com/base/1fbb9e81a2809eaef0bf9b28d9293ee7e73e7bbfba18146d92a77963d39773b5',
            )
            // 创建合约实例
            const contract = new ethers.Contract(contractAddress, ERC20_ABI, provider)
            // 调用totalSupply函数
            const totalSupply = await contract.totalSupply()
            // 将BigNumber转换为字符串
            return ethers.formatUnits(totalSupply, 9)
        } catch (error) {
            console.error('获取totalSupply失败:', error)
            return '0'
        }
    }

    const jumpToEtherscan = async (address) => {
        try {
            await Linking.openURL(`https://basescan.org/token/${address}`)
        } catch (error) {
            console.error('跳转失败:', error)
        }
    }
    return (
        <ScrollView automaticallyAdjustKeyboardInsets={true} showsVerticalScrollIndicator={false}>
            <VStack className="w-full p-4 ">
                <VStack className={'w-full mt-4'}>
                    <HStack className="flex justify-between px-[16px] py-[16px] border border-[--color-border-line] border-b-0 rounded-t-[16px]">
                        <Text className="text-[--color-text]">{`${t('stonks_opening_price')}`}</Text>
                        {detailInfo.open !== undefined ? (
                            <Text className="text-[--color-text]">{`$${detailInfo.open || 0}`}</Text>
                        ) : (
                            <SkeletonLoading background={'#d9d9d9'} highlight={'#ffffff'}>
                                <View className="w-20 h-4 bg-[--color-background-primary100] rounded"></View>
                            </SkeletonLoading>
                        )}
                    </HStack>
                    <HStack className="flex justify-between px-[16px] py-[16px] border border-[--color-border-line] border-b-0">
                        <Text className="text-[--color-text]">{`${t('stonks_previous_closing_price')}`}</Text>
                        {detailInfo.preclose !== undefined ? (
                            <Text className="text-[--color-text]">{`$${detailInfo.preclose || 0}`}</Text>
                        ) : (
                            <SkeletonLoading background={'#d9d9d9'} highlight={'#ffffff'}>
                                <View className="w-20 h-4 bg-[--color-background-primary100] rounded"></View>
                            </SkeletonLoading>
                        )}
                    </HStack>
                    <HStack className="flex justify-between px-[16px] py-[16px] border border-[--color-border-line] border-b-0">
                        <Text className="text-[--color-text] w-1/2">{`${t('stonks_daily_price_range')}`}</Text>
                        {detailInfo.open !== undefined && detailInfo.preclose !== undefined ? (
                            <Text className="text-[--color-text]">{`$${detailInfo.open || 0} - $${detailInfo.preclose || 0}`}</Text>
                        ) : (
                            <SkeletonLoading background={'#d9d9d9'} highlight={'#ffffff'}>
                                <View className="w-20 h-4 bg-[--color-background-primary100] rounded"></View>
                            </SkeletonLoading>
                        )}
                    </HStack>
                    <HStack className="flex justify-between px-[16px] py-[16px] border border-[--color-border-line] rounded-b-[16px]">
                        <Text className="text-[--color-text]">{`${t('commonall_text_contract_address')}`}</Text>
                        {detailInfo.open !== undefined && detailInfo.preclose !== undefined ? (
                            <TouchableOpacity onPress={() => jumpToEtherscan(detailInfo.contract)}>
                                <Text className="text-[14px] text-[--color-text]">
                                    {addressAbbreviationOther(detailInfo.contract)}
                                </Text>
                            </TouchableOpacity>
                        ) : (
                            <SkeletonLoading background={'#d9d9d9'} highlight={'#ffffff'}>
                                <View className="w-20 h-4 bg-[--color-background-primary100] rounded"></View>
                            </SkeletonLoading>
                        )}
                    </HStack>
                </VStack>
                <VStack className={'w-full mt-6'}>
                    <HStack className="flex justify-between px-[16px] py-[16px] border border-[--color-border-line] border-b-0 rounded-t-[16px]">
                        <Text className="text-[--color-text]">{`${t('commonall_filter_title_market_cap')}`}</Text>
                        {detailInfo.marketcap !== undefined ? (
                            <Text className="text-[--color-text]">{`$${formatNumber(detailInfo.marketcap)}`}</Text>
                        ) : (
                            <SkeletonLoading background={'#d9d9d9'} highlight={'#ffffff'}>
                                <View className="w-20 h-4 bg-[--color-background-primary100] rounded"></View>
                            </SkeletonLoading>
                        )}
                    </HStack>
                    <HStack className="flex justify-between px-[16px] py-[16px] border border-[--color-border-line] border-b-0 ">
                        <Text className="text-[--color-text]">{`${t('stonks_shares')}`}</Text>
                        {detailInfo.share !== undefined ? (
                            <Text className="text-[--color-text]">{`${formatNumber(detailInfo.share)}`}</Text>
                        ) : (
                            <SkeletonLoading background={'#d9d9d9'} highlight={'#ffffff'}>
                                <View className="w-20 h-4 bg-[--color-background-primary100] rounded"></View>
                            </SkeletonLoading>
                        )}
                    </HStack>
                    <HStack className="flex justify-between px-[16px] py-[16px] border border-[--color-border-line] border-b-0">
                        <Text className="text-[--color-text]">{`${t('commonall_filter_title_volume')}`}</Text>
                        {detailInfo.volume !== undefined ? (
                            <Text className="text-[--color-text]">{`$${formatNumber(detailInfo.volume)}`}</Text>
                        ) : (
                            <SkeletonLoading background={'#d9d9d9'} highlight={'#ffffff'}>
                                <View className="w-20 h-4 bg-[--color-background-primary100] rounded"></View>
                            </SkeletonLoading>
                        )}
                    </HStack>
                    <HStack className="flex justify-between px-[16px] py-[16px] border border-[--color-border-line] rounded-b-[16px]">
                        <Text className="text-[--color-text]">{`${t('stonks_token_circulating_supply')}`}</Text>
                        {detailInfo.volume !== undefined ? (
                            <Text className="text-[--color-text]">{`${formatNumber(baseTotalSupply)}`}</Text>
                        ) : (
                            <SkeletonLoading background={'#d9d9d9'} highlight={'#ffffff'}>
                                <View className="w-20 h-4 bg-[--color-background-primary100] rounded"></View>
                            </SkeletonLoading>
                        )}
                    </HStack>
                </VStack>
                {detailInfo?.intro && (
                    <VStack className="gap-[16px] mt-[32px]">
                        <Text className="text-[18px] text-[--color-text] font-[500]">{`${t('stonks_about')}`}</Text>
                        <Text className="text-[16px] text-[--color-text] font-[400]">
                            {detailInfo?.intro}
                        </Text>
                    </VStack>
                )}
            </VStack>
        </ScrollView>
    )
})
export default RenderSummaryContent
