import { View, ScrollView, StyleSheet, Pressable } from 'react-native'
import { useState, useEffect, useRef, memo, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { HStack, VStack } from '@/components/ui'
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
import { fmtLocaleBigNumber, fmtNum, pickFirstItem, toNumber } from './financeFormatters'

const ps = (n) => proportionalScale(n)
const pv = (n) => proportionalVerticalScale(n)
const pf = (n) => proportionalFontScale(n)

const isZhLang = (lang) => lang === 'zh' || lang === 'zh_TW'

const cleanIntroText = (raw) =>
    String(raw || '')
        .replace(/\\r\\n/g, '\n')
        .replace(/\\n/g, '\n')
        .replace(/\\r/g, '\n')
        .replace(/\\t/g, '\t')
        .replace(/^[\s\u3000]+|[\s\u3000]+$/g, '')

const ModuleDivider = () => <View style={styles.moduleDivider} />

const OverviewTab = memo(
    ({ symbol, currentUS, extInfo, loading = false, extLoading = false }) => {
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

        const renderSkeleton = (width = ps(80)) => (
            <SkeletonLoading background={skeletonBackground} highlight={skeletonHighlight}>
                <View
                    className="bg-[--color-background-primary100]"
                    style={{ width, height: pv(16), borderRadius: ps(4) }}
                />
            </SkeletonLoading>
        )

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
            <HStack className="justify-between items-center" style={styles.infoRow}>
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
                            {t('stonks_detail_intro')}
                        </AppText>
                        {!isDetailLoaded && !isOverviewLoaded ? (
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
                                            className="text-[--color-text-green-deep]"
                                            style={styles.expandText}
                                            fontFamily="medium"
                                        >
                                            {introExpanded
                                                ? t('stonks_detail_show_less')
                                                : t('stonks_detail_show_more')}
                                        </AppText>
                                    </Pressable>
                                )}
                            </View>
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
                                peRatio,
                                fmtNum(2),
                                t('stonks_detail_pb_ratio'),
                                pbRatio,
                                fmtNum(2),
                                isOverviewLoaded && isDetailLoaded,
                            )}
                            {renderKeyIndicatorRow(
                                t('stonks_detail_total_shares'),
                                overview.share_class_shares_outstanding,
                                fmtBigNumber,
                                t('stonks_detail_total_market_cap'),
                                overview.market_cap,
                                fmtBigNumber,
                                isOverviewLoaded,
                            )}
                            {renderKeyIndicatorRow(
                                t('stonks_detail_52w_high'),
                                null,
                                () => null,
                                t('stonks_detail_52w_low'),
                                null,
                                () => null,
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
    expandBtn: {
        marginTop: pv(8),
        alignSelf: 'flex-start',
    },
    expandText: {
        fontSize: pf(13),
        lineHeight: pf(18),
    },
    moduleDivider: {
        height: StyleSheet.hairlineWidth,
        width: '100%',
        backgroundColor: 'rgba(255,255,255,0.04)',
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
