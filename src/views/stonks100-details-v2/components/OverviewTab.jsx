import { View, ScrollView, StyleSheet, Pressable } from 'react-native'
import { useState, useEffect, useRef, memo } from 'react'
import { useTranslation } from 'react-i18next'
import { HStack, VStack } from '@/components/ui'
import { formatNumber } from '@/utils/utils.js'
import SkeletonLoading from 'expo-skeleton-loading'
import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import { useNavigation, StackActions } from '@react-navigation/native'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import { useSelector } from 'react-redux'

const ps = (n) => proportionalScale(n)
const pv = (n) => proportionalVerticalScale(n)
const pf = (n) => proportionalFontScale(n)

const isZhLang = (lang) => lang === 'zh' || lang === 'zh_TW'

const OverviewTab = memo(({ symbol, currentUS, loading = false }) => {
    const { t, i18n } = useTranslation()
    const navigation = useNavigation()
    const [introExpanded, setIntroExpanded] = useState(false)
    const [introNeedsTruncation, setIntroNeedsTruncation] = useState(false)
    const introMeasuredRef = useRef(false)
    const detail = currentUS || {}
    const { theme } = useSelector((state) => state.user)

    const skeletonBackground = theme === 'light' ? '#FFFFFF' : '#000000'
    const skeletonHighlight = theme === 'light' ? '#EAEAEA' : '#191919'
    useEffect(() => {
        introMeasuredRef.current = false
        setIntroNeedsTruncation(false)
        setIntroExpanded(false)
    }, [symbol])

    const onIntroTextLayout = (e) => {
        if (introMeasuredRef.current) return
        introMeasuredRef.current = true
        const { lines } = e.nativeEvent
        if (lines && lines.length > 4) {
            setIntroNeedsTruncation(true)
        }
    }

    const formatMarketCap = (value) => {
        if (value === undefined || value === null) return '--'
        const num = Number(value)
        if (isNaN(num)) return '--'
        if (isZhLang(i18n.language)) {
            if (num >= 1e12) return `${(num / 1e12).toFixed(2)}万亿`
            if (num >= 1e8) return `${(num / 1e8).toFixed(2)}亿`
            if (num >= 1e4) return `${(num / 1e4).toFixed(2)}万`
            return formatNumber(num)
        }
        if (num >= 1e12) return `${(num / 1e12).toFixed(2)}T`
        if (num >= 1e9) return `${(num / 1e9).toFixed(2)}B`
        if (num >= 1e6) return `${(num / 1e6).toFixed(2)}M`
        return formatNumber(num)
    }

    const displayName = isZhLang(i18n.language)
        ? detail?.name_zh || detail?.name
        : detail?.name || detail?.name_zh

    const displayIntro = detail?.intro || detail?.description || '--'

    const renderSkeleton = (width = ps(80)) => (
        <SkeletonLoading background={skeletonBackground} highlight={skeletonHighlight}>
            <View
                className="bg-[--color-background-primary100]"
                style={{ width, height: pv(16), borderRadius: ps(4) }}
            />
        </SkeletonLoading>
    )

    const renderMetricItem = (label, value) => (
        <VStack style={styles.metricItem}>
            <AppText
                className="text-[--color-text-subtle]"
                style={styles.metricLabel}
                fontFamily="regular"
            >
                {label}
            </AppText>
            {loading ? (
                renderSkeleton(ps(70))
            ) : (
                <AppText
                    className="text-[--color-text] font-[600]"
                    style={styles.metricValue}
                    fontFamily="semibold"
                    useFontForAllLanguages
                >
                    {value ?? '--'}
                </AppText>
            )}
        </VStack>
    )

    const renderInfoRow = (label, value, isLast) => (
        <HStack
            className={`justify-between items-center ${isLast ? '' : 'border-b border-[--color-border-line]'}`}
            style={styles.infoRow}
        >
            <AppText
                className="text-[--color-text-subtle]"
                style={styles.infoLabel}
                fontFamily="regular"
            >
                {label}
            </AppText>
            {loading ? (
                renderSkeleton(ps(80))
            ) : (
                <AppText
                    className="text-[--color-text] font-[500]"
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
                        {t('stonks_overview_intro')}
                    </AppText>
                    {loading ? (
                        <VStack style={{ gap: pv(8) }}>
                            {renderSkeleton(ps(280))}
                            {renderSkeleton(ps(260))}
                            {renderSkeleton(ps(200))}
                        </VStack>
                    ) : (
                        <View>
                            <AppText
                                className="text-[--color-text]"
                                style={styles.introText}
                                numberOfLines={
                                    introExpanded || !introNeedsTruncation ? undefined : 4
                                }
                                onTextLayout={onIntroTextLayout}
                                fontFamily="regular"
                                useFontForAllLanguages
                            >
                                {displayIntro}
                            </AppText>
                            {introNeedsTruncation && (
                                <Pressable
                                    onPress={() => setIntroExpanded((v) => !v)}
                                    hitSlop={8}
                                    style={styles.expandBtn}
                                >
                                    <AppText
                                        className="text-[--color-text-subtle]"
                                        style={styles.expandText}
                                        fontFamily="regular"
                                    >
                                        {introExpanded
                                            ? t('stonks_overview_collapse')
                                            : t('stonks_overview_expand')}
                                    </AppText>
                                </Pressable>
                            )}
                        </View>
                    )}
                </VStack>

                {/* 关键指标 */}
                <VStack style={styles.section}>
                    <AppText
                        className="text-[--color-text] font-[600]"
                        style={styles.sectionTitle}
                        fontFamily="semibold"
                    >
                        {t('stonks_overview_key_metrics')}
                    </AppText>
                    <View style={styles.metricsGrid}>
                        <HStack style={styles.metricsRow}>
                            {renderMetricItem(
                                t('stonks_opening_price'),
                                detail?.open !== undefined ? `$${detail.open}` : '--',
                            )}
                            {renderMetricItem(
                                t('stonks_previous_closing_price'),
                                detail?.preclose !== undefined ? `$${detail.preclose}` : '--',
                            )}
                        </HStack>
                        <HStack style={styles.metricsRow}>
                            {renderMetricItem(
                                t('stonks_overview_total_shares'),
                                detail?.share !== undefined ? formatNumber(detail.share) : '--',
                            )}
                            {renderMetricItem(
                                t('stonks_overview_market_cap'),
                                detail?.marketcap !== undefined
                                    ? formatMarketCap(detail.marketcap)
                                    : '--',
                            )}
                        </HStack>
                        <HStack style={styles.metricsRow}>
                            {renderMetricItem(
                                t('stonks_24h_high'),
                                detail?.high !== undefined ? `$${detail.high}` : '--',
                            )}
                            {renderMetricItem(
                                t('stonks_24h_low'),
                                detail?.low !== undefined ? `$${detail.low}` : '--',
                            )}
                        </HStack>
                    </View>
                </VStack>

                {/* 基本资料 */}
                <VStack style={styles.section}>
                    <AppText
                        className="text-[--color-text] font-[600]"
                        style={styles.sectionTitle}
                        fontFamily="semibold"
                    >
                        {t('stonks_overview_basic_info')}
                    </AppText>
                    <VStack
                        className="border border-[--color-border-line] rounded-[12px]"
                        style={styles.infoCard}
                    >
                        {renderInfoRow(t('stonks_overview_symbol'), detail?.symbol)}
                        {renderInfoRow(t('stonks_overview_name'), displayName, true)}
                    </VStack>
                </VStack>
            </ScrollView>

            <AppButton
                style={styles.tradeButton}
                textStyle={styles.tradeButtonText}
                textClassName=""
                onPress={() => {
                    if (!currentUS?.symbol) return
                    const navState = navigation.getState?.()
                    const routes = navState?.routes || []
                    for (let i = routes.length - 2; i >= 0; i--) {
                        const r = routes[i]
                        if (
                            r?.name === 'Stonks100DetailsV2' &&
                            (r?.params?.symbol === currentUS.symbol ||
                                r?.params?.detailInfo?.symbol === currentUS.symbol)
                        ) {
                            navigation.dispatch(StackActions.pop(routes.length - 1 - i))
                            return
                        }
                    }
                    navigation.navigate('Stonks100DetailsV2', currentUS)
                }}
                type="darkdeal"
            >
                {t('commonall_enterfield_btn_trade')}
            </AppButton>
        </View>
    )
})

const styles = StyleSheet.create({
    wrapper: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: ps(16),
        paddingBottom: pv(16),
    },
    section: {
        marginTop: pv(20),
        gap: pv(12),
    },
    sectionTitle: {
        fontSize: pf(16),
        lineHeight: pf(22),
    },
    introText: {
        fontSize: pf(14),
        lineHeight: pf(22),
    },
    expandBtn: {
        marginTop: pv(8),
    },
    expandText: {
        fontSize: pf(13),
        lineHeight: pf(18),
    },
    metricsGrid: {
        gap: pv(16),
    },
    metricsRow: {
        justifyContent: 'space-between',
    },
    metricItem: {
        flex: 1,
        gap: pv(4),
    },
    metricLabel: {
        fontSize: pf(12),
        lineHeight: pf(18),
    },
    metricValue: {
        fontSize: pf(16),
        lineHeight: pf(22),
    },
    infoCard: {
        overflow: 'hidden',
    },
    infoRow: {
        paddingHorizontal: ps(16),
        paddingVertical: pv(14),
    },
    infoLabel: {
        fontSize: pf(14),
        lineHeight: pf(20),
    },
    infoValue: {
        fontSize: pf(14),
        lineHeight: pf(20),
    },
    tradeButton: {
        height: pv(44),
        marginHorizontal: pv(16),
        marginVertical: pv(16),
        borderRadius: pv(22),
    },
    tradeButtonText: {
        fontSize: pf(16),
        fontWeight: '500',
    },
})

export default OverviewTab
