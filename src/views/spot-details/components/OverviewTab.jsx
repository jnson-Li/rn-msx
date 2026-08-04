import { View, ScrollView, StyleSheet, Pressable } from 'react-native'
import { useState, useEffect, memo, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { HStack, VStack } from '@/components/ui'

import { Skeleton } from '@/components/ui/skeleton'
import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import { useNavigation } from '@react-navigation/native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import navigation from '@/navigation/navigation'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import { fmtLocaleBigNumber, fmtNum, pickFirstItem, toNumber } from './financeFormatters'

const ps = (n) => proportionalScale(n)
const pv = (n) => proportionalVerticalScale(n)
const pf = (n) => proportionalFontScale(n)

const SKELETON_COLOR = 'bg-[--color-background-primary100]'

const isZhLang = (lang) => lang === 'zh' || lang === 'zh_TW'

const SkBlock = ({ width, height = pv(16) }) => (
    <Skeleton variant="rounded" startColor={SKELETON_COLOR} style={{ width, height }} />
)

const cleanIntroText = (raw) =>
    String(raw || '')
        .replace(/\\r\\n/g, '\n')
        .replace(/\\n/g, '\n')
        .replace(/\\r/g, '\n')
        .replace(/\\t/g, '\t')
        .replace(/^[\s\u3000]+|[\s\u3000]+$/g, '')

const ModuleDivider = () => (
    <View className="bg-[--color-border-line04]" style={styles.moduleDivider} />
)

const OverviewTab = memo(
    ({
        symbol,
        currentUS,
        extInfo,
        loading = false,
        extLoading = false,
        tradeTargetMode = 'spot',
    }) => {
        const { t, i18n } = useTranslation()
        const insets = useSafeAreaInsets()
        // const navigation = useNavigation()
        const [introExpanded, setIntroExpanded] = useState(false)
        const detail = currentUS || {}
        const bottomActionMarginBottom = useMemo(
            () => Math.max(insets.bottom, pv(12)),
            [insets.bottom],
        )

        useEffect(() => {
            setIntroExpanded(false)
        }, [symbol])

        const overview = extInfo?.overview || {}
        const balanceItem = pickFirstItem(extInfo?.balance_sheets) || {}

        const fmtBigNumber = (v) => fmtLocaleBigNumber(v, i18n.language)

        const displayName =
            overview.name ||
            (isZhLang(i18n.language)
                ? detail?.name_zh || detail?.name
                : detail?.name || detail?.name_zh)

        const introSource = overview.description || detail?.intro || detail?.description
        const cleanedIntro = useMemo(() => cleanIntroText(introSource), [introSource])
        const displayIntro = cleanedIntro || '--'

        const isOverviewLoaded = !extLoading && extInfo !== null && extInfo !== undefined
        const isDetailLoaded = !loading

        const peRatio = useMemo(() => {
            const price = toNumber(detail?.price)
            const eps = toNumber(overview.earnings_per_share)
            if (price === null || eps === null || eps === 0) return null
            return price / eps
        }, [detail?.price, overview.earnings_per_share])

        const pbRatio = useMemo(() => {
            const price = toNumber(detail?.price)
            const bvps = toNumber(balanceItem.book_value_per_share)
            if (price === null || bvps === null || bvps === 0) return null
            return price / bvps
        }, [detail?.price, balanceItem.book_value_per_share])

        const renderSkeleton = (width = ps(80)) => <SkBlock width={width} />

        // 关键指标 一行两个：左项左对齐，右项右对齐
        const renderKeyIndicatorRow = (
            leftLabel,
            leftValue,
            leftFmt,
            rightLabel,
            rightValue,
            rightFmt,
            loaded,
        ) => {
            const renderValueText = (value, formatter) => {
                if (!loaded) {
                    return renderSkeleton(ps(70))
                }
                if (value === undefined || value === null || value === '') {
                    return (
                        <AppText
                            className="text-[--color-text]"
                            style={styles.metricValue}
                            fontFamily="semibold"
                            useFontForAllLanguages
                        >
                            --
                        </AppText>
                    )
                }
                const formatted = formatter ? formatter(value) : value
                if (formatted === null || formatted === undefined) {
                    return (
                        <AppText
                            className="text-[--color-text]"
                            style={styles.metricValue}
                            fontFamily="semibold"
                            useFontForAllLanguages
                        >
                            --
                        </AppText>
                    )
                }
                return (
                    <AppText
                        className="text-[--color-text] font-[600]"
                        style={styles.metricValue}
                        fontFamily="semibold"
                        useFontForAllLanguages
                    >
                        {formatted}
                    </AppText>
                )
            }

            return (
                <HStack style={styles.indicatorRow}>
                    <VStack style={styles.indicatorCellLeft}>
                        <AppText
                            className="text-[--color-text-subtle]"
                            style={styles.metricLabel}
                            fontFamily="regular"
                        >
                            {leftLabel}
                        </AppText>
                        {renderValueText(leftValue, leftFmt)}
                    </VStack>
                    <VStack style={styles.indicatorCellRight}>
                        <AppText
                            className="text-[--color-text-subtle]"
                            style={[styles.metricLabel, styles.alignRight]}
                            fontFamily="regular"
                        >
                            {rightLabel}
                        </AppText>
                        {renderValueText(rightValue, rightFmt)}
                    </VStack>
                </HStack>
            )
        }

        const renderInfoRow = (label, value) => (
            <HStack className="items-center justify-between" style={styles.infoRow}>
                <AppText
                    className="text-[--color-text-subtle]"
                    style={styles.infoLabel}
                    fontFamily="regular"
                >
                    {label}
                </AppText>
                {!isDetailLoaded && !isOverviewLoaded ? (
                    renderSkeleton(ps(80))
                ) : (
                    <AppText
                        className="text-[--color-text] w-1/2 text-right font-[500]"
                        style={styles.infoValue}
                        fontFamily="medium"
                        useFontForAllLanguages
                    >
                        {value ?? '--'}
                    </AppText>
                )}
            </HStack>
        )

        return (
            <View style={styles.wrapper}>
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.scrollContent}
                >
                    {/* 简介 */}
                    <VStack style={styles.section}>
                        <AppText
                            className="text-[--color-text] font-[600]"
                            style={styles.sectionTitle}
                            fontFamily="semibold"
                        >
                            {t('stonks_detail_intro')}
                        </AppText>
                        {!isOverviewLoaded ? (
                            <VStack style={{ gap: pv(8) }}>
                                {renderSkeleton(ps(280))}
                                {renderSkeleton(ps(260))}
                                {/* {renderSkeleton(ps(200))} */}
                            </VStack>
                        ) : (
                            <Pressable onPress={() => setIntroExpanded((v) => !v)}>
                                <AppText
                                    className="text-[--color-text]"
                                    style={styles.introText}
                                    numberOfLines={introExpanded ? undefined : 4}
                                    fontFamily="regular"
                                    useFontForAllLanguages
                                >
                                    {displayIntro}
                                </AppText>
                            </Pressable>
                        )}
                    </VStack>

                    <ModuleDivider />

                    {/* 关键指标 */}
                    <VStack style={styles.section}>
                        <AppText
                            className="text-[--color-text] font-[600]"
                            style={styles.sectionTitle}
                            fontFamily="semibold"
                        >
                            {t('stonks_detail_key_indicators')}
                        </AppText>
                        <VStack style={styles.indicatorList}>
                            {renderKeyIndicatorRow(
                                t('stonks_detail_pe_ratio'),
                                '--',
                                // peRatio,
                                fmtNum(2),
                                t('stonks_detail_pb_ratio'),
                                // overview.price_to_book,
                                '--',
                                fmtNum(2),
                                isOverviewLoaded && isDetailLoaded,
                            )}
                            {renderKeyIndicatorRow(
                                t('stonks_detail_total_shares'),
                                // overview.share_class_shares_outstanding,
                                '--',
                                fmtBigNumber,
                                t('stonks_detail_total_market_cap'),
                                // overview.market_cap,
                                '--',
                                fmtBigNumber,
                                isOverviewLoaded,
                            )}
                            {renderKeyIndicatorRow(
                                t('stonks_detail_52w_high'),
                                // overview.highest52weeks_price,
                                '--',
                                fmtNum(2),
                                t('stonks_detail_52w_low'),
                                // overview.lowest52weeks_price,
                                '--',
                                fmtNum(2),
                                isOverviewLoaded,
                            )}
                        </VStack>
                    </VStack>

                    <ModuleDivider />

                    {/* 基本资料 */}
                    <VStack style={styles.section}>
                        <AppText
                            className="text-[--color-text] font-[600]"
                            style={styles.sectionTitle}
                            fontFamily="semibold"
                        >
                            {t('stonks_detail_basic_info')}
                        </AppText>
                        <VStack style={styles.infoList}>
                            {renderInfoRow(
                                t('stonks_code'),
                                overview.stock || detail?.symbol || symbol,
                            )}
                            {renderInfoRow(t('stonks_detail_name'), displayName)}
                            {renderInfoRow(
                                t('stonks_detail_listing_date'),
                                overview.list_date || detail?.list_date,
                            )}
                        </VStack>
                    </VStack>
                </ScrollView>

                <AppButton
                    style={[styles.bottomAction, { marginBottom: bottomActionMarginBottom }]}
                    textStyle={styles.tradeButtonText}
                    textClassName=""
                    onPress={() => {
                        if (!currentUS?.symbol) return
                        // 详情页复用这个概括面板时，保持交易入口回到当前品类。
                        navigation.navigateToBottomTab('ContractPage', {
                            mode: tradeTargetMode,
                            symbol: currentUS.symbol,
                        })
                    }}
                    type="contrast"
                >
                    {t('commonall_enterfield_btn_trade')}
                </AppButton>
            </View>
        )
    },
)

const styles = StyleSheet.create({
    wrapper: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: ps(16),
        paddingBottom: pv(16),
    },
    section: {
        gap: pv(12),
        paddingTop: pv(8),
    },
    sectionTitle: {
        fontSize: pf(16),
        lineHeight: pf(22),
    },
    introText: {
        fontSize: pf(14),
        lineHeight: pf(22),
    },
    moduleDivider: {
        height: StyleSheet.hairlineWidth,
        width: '100%',
        // 颜色改走 --color-border-line04（深色值与原来的 rgba(255,255,255,0.04) 完全一致）
        marginVertical: pv(12),
    },
    indicatorList: {
        gap: pv(16),
    },
    indicatorRow: {
        alignItems: 'flex-start',
    },
    indicatorCellLeft: {
        flex: 1,
        gap: pv(6),
        alignItems: 'flex-start',
    },
    indicatorCellRight: {
        flex: 1,
        gap: pv(6),
        alignItems: 'flex-end',
    },
    metricLabel: {
        fontSize: pf(13),
        lineHeight: pf(18),
    },
    alignRight: {
        textAlign: 'right',
    },
    metricValue: {
        fontSize: pf(16),
        lineHeight: pf(22),
    },
    infoList: {
        gap: 0,
    },
    infoRow: {
        paddingVertical: pv(6),
    },
    infoLabel: {
        fontSize: pf(14),
        lineHeight: pf(20),
    },
    infoValue: {
        fontSize: pf(14),
        lineHeight: pf(20),
    },
    bottomAction: {
        height: pv(44),
        marginHorizontal: ps(16),
        marginTop: pv(16),
        borderRadius: pv(22),
    },
    tradeButtonText: {
        fontSize: pf(16),
        fontWeight: '500',
    },
})

export default OverviewTab
