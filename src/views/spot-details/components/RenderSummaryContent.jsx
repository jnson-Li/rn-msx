import { View, Pressable, ScrollView, StyleSheet } from 'react-native'
import { useState, useEffect, memo } from 'react'
import { HStack, VStack } from '@/components/ui'
import SkeletonLoading from 'expo-skeleton-loading'
import { formatNumber, addressAbbreviationOther } from '@/utils/utils.js'
import { queryUsStocksDetail } from '@/api/us-trade.js'
import { useTranslation } from 'react-i18next'
import { ethers } from 'ethers'
import * as Linking from 'expo-linking'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import AppText from '@/components/AppText'

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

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

    const getStockDetail = async () => {
        try {
            const res = await queryUsStocksDetail(symbol, { lang: i18n.language })
            if (res.extra.code == 0) {
                setDetailInfo(res.data)
            }
            // setBaseTotalSupply(await getBaseTotalSupply(res.data.contract))
        } catch (error) {
            console.error('Error fetching stock details:', error)
        }
    }

    const getBaseTotalSupply = async (contractAddress) => {
        try {
            const provider = new ethers.JsonRpcProvider(
                'https://rpc.ankr.com/base/1fbb9e81a2809eaef0bf9b28d9293ee7e73e7bbfba18146d92a77963d39773b5',
            )
            const contract = new ethers.Contract(contractAddress, ERC20_ABI, provider)
            const totalSupply = await contract.totalSupply()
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

    const renderValueOrSkeleton = (condition, value, skeletonWidth = scaleUp(80)) => {
        if (condition) {
            return (
                <AppText
                    className="text-[--color-text]"
                    style={styles.valueText}
                    fontFamily="regular"
                    useFontForAllLanguages
                >
                    {value}
                </AppText>
            )
        }

        return (
            <SkeletonLoading background={'#d9d9d9'} highlight={'#ffffff'}>
                <View
                    className="bg-[--color-background-primary100]"
                    style={[styles.valueSkeleton, { width: skeletonWidth }]}
                />
            </SkeletonLoading>
        )
    }

    return (
        <ScrollView automaticallyAdjustKeyboardInsets={true} showsVerticalScrollIndicator={false}>
            <VStack className="w-full" style={styles.root}>
                <VStack className="w-full" style={styles.section}>
                    <HStack
                        className="flex justify-between border border-[--color-border-line] border-b-0 rounded-t-[16px]"
                        style={styles.row}
                    >
                        <AppText
                            className="text-[--color-text]"
                            style={styles.labelText}
                            fontFamily="regular"
                        >
                            {`${t('stonks_opening_price')}`}
                        </AppText>
                        {renderValueOrSkeleton(
                            detailInfo.open !== undefined,
                            `$${detailInfo.open || 0}`,
                        )}
                    </HStack>
                    <HStack
                        className="flex justify-between border border-[--color-border-line] border-b-0"
                        style={styles.row}
                    >
                        <AppText
                            className="text-[--color-text]"
                            style={styles.labelText}
                            fontFamily="regular"
                        >
                            {`${t('stonks_previous_closing_price')}`}
                        </AppText>
                        {renderValueOrSkeleton(
                            detailInfo.preclose !== undefined,
                            `$${detailInfo.preclose || 0}`,
                        )}
                    </HStack>
                    <HStack
                        className="flex justify-between border border-[--color-border-line] border-b-0"
                        style={styles.row}
                    >
                        <AppText
                            className="text-[--color-text] w-1/2"
                            style={styles.labelText}
                            fontFamily="regular"
                        >
                            {`${t('stonks_daily_price_range')}`}
                        </AppText>
                        {renderValueOrSkeleton(
                            detailInfo.open !== undefined && detailInfo.preclose !== undefined,
                            `$${detailInfo.open || 0} - $${detailInfo.preclose || 0}`,
                            scaleUp(120),
                        )}
                    </HStack>
                    <HStack
                        className="flex justify-between border border-[--color-border-line] rounded-b-[16px]"
                        style={styles.row}
                    >
                        <AppText
                            className="text-[--color-text]"
                            style={styles.labelText}
                            fontFamily="regular"
                        >
                            {`${t('commonall_text_contract_address')}`}
                        </AppText>
                        {detailInfo.open !== undefined && detailInfo.preclose !== undefined ? (
                            <Pressable onPress={() => jumpToEtherscan(detailInfo.contract)}>
                                <AppText
                                    className="text-[--color-text]"
                                    style={styles.contractText}
                                    fontFamily="regular"
                                >
                                    {addressAbbreviationOther(detailInfo.contract)}
                                </AppText>
                            </Pressable>
                        ) : (
                            <SkeletonLoading background={'#d9d9d9'} highlight={'#ffffff'}>
                                <View
                                    className="bg-[--color-background-primary100]"
                                    style={styles.valueSkeleton}
                                />
                            </SkeletonLoading>
                        )}
                    </HStack>
                </VStack>
                <VStack className="w-full" style={styles.marketSection}>
                    <HStack
                        className="flex justify-between border border-[--color-border-line] border-b-0 rounded-t-[16px]"
                        style={styles.row}
                    >
                        <AppText
                            className="text-[--color-text]"
                            style={styles.labelText}
                            fontFamily="regular"
                        >
                            {`${t('commonall_filter_title_market_cap')}`}
                        </AppText>
                        {renderValueOrSkeleton(
                            detailInfo.marketcap !== undefined,
                            `$${formatNumber(detailInfo.marketcap)}`,
                        )}
                    </HStack>
                    <HStack
                        className="flex justify-between border border-[--color-border-line] border-b-0"
                        style={styles.row}
                    >
                        <AppText
                            className="text-[--color-text]"
                            style={styles.labelText}
                            fontFamily="regular"
                        >
                            {`${t('stonks_shares')}`}
                        </AppText>
                        {renderValueOrSkeleton(
                            detailInfo.share !== undefined,
                            `${formatNumber(detailInfo.share)}`,
                        )}
                    </HStack>
                    <HStack
                        className="flex justify-between border border-[--color-border-line] rounded-b-[16px]"
                        style={styles.row}
                    >
                        <AppText
                            className="text-[--color-text]"
                            style={styles.labelText}
                            fontFamily="regular"
                        >
                            {`${t('commonall_filter_title_volume')}`}
                        </AppText>
                        {renderValueOrSkeleton(
                            detailInfo.volume !== undefined,
                            `$${formatNumber(detailInfo.volume)}`,
                        )}
                    </HStack>
                    {/* <HStack
                        className="flex justify-between border border-[--color-border-line] rounded-b-[16px]"
                        style={styles.row}
                    >
                        <AppText className="text-[--color-text]" style={styles.labelText} fontFamily="regular">
                            {`${t('stonks_token_circulating_supply')}`}
                        </AppText>
                        {renderValueOrSkeleton(
                            detailInfo.volume !== undefined,
                            `${formatNumber(baseTotalSupply)}`,
                        )}
                    </HStack> */}
                </VStack>
                {detailInfo?.intro && (
                    <VStack style={styles.aboutSection}>
                        <AppText
                            className="text-[--color-text] font-[500]"
                            style={styles.aboutTitle}
                            fontFamily="medium"
                        >
                            {`${t('stonks_about')}`}
                        </AppText>
                        <AppText
                            className="text-[--color-text] font-[400]"
                            style={styles.aboutBody}
                            fontFamily="regular"
                        >
                            {detailInfo?.intro}
                        </AppText>
                    </VStack>
                )}
            </VStack>
        </ScrollView>
    )
})

const styles = StyleSheet.create({
    root: {
        padding: scaleUp(16),
    },
    section: {
        marginTop: scaleUpVertical(16),
    },
    marketSection: {
        marginTop: scaleUpVertical(24),
    },
    row: {
        paddingHorizontal: scaleUp(16),
        paddingVertical: scaleUpVertical(16),
    },
    labelText: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(20),
    },
    valueText: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(20),
    },
    contractText: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(20),
    },
    valueSkeleton: {
        width: scaleUp(80),
        height: scaleUpVertical(16),
        borderRadius: scaleUp(4),
    },
    aboutSection: {
        gap: scaleUpVertical(16),
        marginTop: scaleUpVertical(32),
    },
    aboutTitle: {
        fontSize: scaleUpFont(18),
        lineHeight: scaleUpFont(24),
    },
    aboutBody: {
        fontSize: scaleUpFont(16),
        lineHeight: scaleUpFont(24),
    },
})

export default RenderSummaryContent
