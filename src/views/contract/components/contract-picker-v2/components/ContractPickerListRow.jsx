import React, { memo } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import AppText from '@/components/AppText'
import OpeningCountdown from '@/components/OpeningCountdown'
import {
    useEnqueueOpeningCountdownOnExpire,
    useListOpeningCountdownContext,
} from '@/features/opening-countdown'
import Blurred3DBadge from '@/components/Blurred3DImage'
import FavoriteIcon from '@/assets/icon/FavoriteIcon'
import { formatNumberWithCommasFixed2, truncateDecimals2 } from '@/utils/utils.js'
import {
    isMiniTickerDashPlaceholder,
    MINI_TICKER_DASH,
} from '@/features/market/realtime/miniTickerUtils'
import { jsTheme } from '@/theme/jstheme'
import {
    getMarketRowPrimarySymbol,
    getMarketRowSubtitle,
    getItemProduct,
    shouldShowMarketRowPerpetualTag,
    shouldShowMarketRowUsdtSuffix,
    usesMarketRowStackedSymbolLayout,
} from '@/utils/marketRowSymbolDisplay'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: proportionalVerticalScale(58),
        paddingVertical: proportionalVerticalScale(8),
    },
    favoriteWrap: {
        width: proportionalScale(24),
        alignItems: 'flex-start',
        justifyContent: 'center',
        marginRight: proportionalScale(10),
    },
    iconWrap: {
        width: proportionalScale(32),
        height: proportionalScale(32),
        borderRadius: 999,
        overflow: 'hidden',
        marginRight: proportionalScale(10),
    },
    content: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    left: {
        flex: 1,
        minWidth: 0,
        paddingRight: proportionalScale(12),
    },
    symbolStack: {
        alignSelf: 'stretch',
        width: '100%',
    },
    symbolNameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-start',
        alignSelf: 'stretch',
        width: '100%',
    },
    symbolPrimaryText: {
        flexShrink: 1,
        minWidth: 0,
    },
    symbolText: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(20),
    },
    symbolText12: {
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalFontScale(16),
    },
    suffixText: {
        alignSelf: 'flex-start',
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalFontScale(18),
        // backgroundColor: 'green',
    },
    right: {
        alignItems: 'flex-end',
    },
    badge: {
        marginLeft: proportionalScale(6),
        paddingHorizontal: proportionalScale(5),
        paddingVertical: proportionalVerticalScale(2),
        borderRadius: proportionalScale(4),
    },
})

function renderHighlightedText(text, keyword, highlightColor) {
    const value = String(text ?? '')
    const normalizedKeyword = String(keyword ?? '').trim()

    if (!value || !normalizedKeyword) return value

    const lowerValue = value.toLowerCase()
    const lowerKeyword = normalizedKeyword.toLowerCase()
    const parts = []
    let startIndex = 0
    let matchIndex = lowerValue.indexOf(lowerKeyword)

    while (matchIndex !== -1) {
        if (matchIndex > startIndex) {
            parts.push(value.slice(startIndex, matchIndex))
        }

        const endIndex = matchIndex + normalizedKeyword.length
        parts.push(
            <AppText
                key={`highlight-${matchIndex}`}
                fontFamily="medium"
                style={{ color: highlightColor }}
                useFontForAllLanguages
            >
                {value.slice(matchIndex, endIndex)}
            </AppText>,
        )

        startIndex = endIndex
        matchIndex = lowerValue.indexOf(lowerKeyword, startIndex)
    }

    if (startIndex < value.length) {
        parts.push(value.slice(startIndex))
    }

    return parts
}

function HighlightLabel({ text, keyword, highlightColor, style, className, numberOfLines }) {
    const content = renderHighlightedText(text, keyword, highlightColor)

    return (
        <AppText
            fontFamily="medium"
            className={className}
            style={style}
            numberOfLines={numberOfLines}
            ellipsizeMode="tail"
            useFontForAllLanguages
        >
            {content}
        </AppText>
    )
}

const ContractPickerListRow = memo(function ContractPickerListRow({
    item,
    quote,
    keyword,
    searchHighlightColor = '#BCFF2F',
    language,
    activeCategory,
    onPressItem,
    onToggleFavorite,
    isFavoritePending = false,
    forceDark = false,
}) {
    const { t } = useTranslation()
    const { theme, priceColorConfig } = useSelector((state) => state.user)
    const isFavorite =
        item?.is_favorite === 1 || item?.isFavorite === 1 || item?.isFavorite === true
    const priceSource = quote?.price ?? quote?.lastPrice ?? item?.price ?? item?.lastPrice ?? 0
    const changeSource =
        quote?.changePct ??
        quote?.todaysChangePerc ??
        item?.todaysChangePerc ??
        item?.changePct ??
        0
    const isPriceDash = isMiniTickerDashPlaceholder(priceSource)
    const isChangeDash = isMiniTickerDashPlaceholder(changeSource)
    const price = isPriceDash ? MINI_TICKER_DASH : Number(priceSource)
    const changePct = isChangeDash ? MINI_TICKER_DASH : Number(changeSource)
    const changeColor =
        isChangeDash
            ? jsTheme[theme].colorTextSubtle
            : Number(changePct) > 0
              ? priceColorConfig?.upColor || '#00C805'
              : Number(changePct) < 0
                ? priceColorConfig?.downColor || '#FF5000'
                : jsTheme[theme].colorTextSubtle
    const product = getItemProduct(item)
    const priceText = `$${formatNumberWithCommasFixed2(
        price,
        '--',
        product === 1 ? 2 : undefined,
    )}`
    const changeText = isChangeDash
        ? '--%'
        : `${Number(changePct) > 0 ? '+' : ''}${truncateDecimals2(changePct, 2)}%`
    const primarySymbol = getMarketRowPrimarySymbol(item, activeCategory)
    const subtitleText = getMarketRowSubtitle(item, language)
    const showUsdtSuffix = shouldShowMarketRowUsdtSuffix(item, activeCategory)
    const showPerpetualTag = shouldShowMarketRowPerpetualTag(item, activeCategory)
    const useStackedLayout = usesMarketRowStackedSymbolLayout(item, activeCategory)
    const quoteLastPrice = quote?.price ?? quote?.lastPrice
    const countdownCtx = useListOpeningCountdownContext()
    const { showCountdown: showOpeningCountdown, openTime: gateOpenTime } =
        countdownCtx?.getRowCountdownState?.(item) ?? {
            showCountdown: false,
            openTime: undefined,
        }
    useEnqueueOpeningCountdownOnExpire({
        enabled: !!showOpeningCountdown,
        openTime: gateOpenTime,
        item,
        enqueueExpired: countdownCtx?.enqueueExpired,
    })

    const renderSymbolBlock = () => {
        if (!useStackedLayout) {
            return (
                <HighlightLabel
                    text={String(item?.symbol ?? '')}
                    keyword={keyword}
                    highlightColor={searchHighlightColor}
                    className="text-[--color-text]"
                    style={[styles.symbolText, styles.symbolPrimaryText]}
                    numberOfLines={1}
                />
            )
        }

        return (
            <View style={styles.symbolStack} className="flex flex-col justify-start gap-1">
                <View style={styles.symbolNameRow}>
                    <HighlightLabel
                        text={primarySymbol}
                        keyword={keyword}
                        highlightColor={searchHighlightColor}
                        className="text-[--color-text]"
                        style={[styles.symbolText, styles.symbolPrimaryText]}
                        numberOfLines={1}
                    />
                    {showUsdtSuffix ? (
                        <AppText
                            fontFamily="medium"
                            className="ml-1 text-[--color-text-subtle]"
                            style={styles.suffixText}
                        >
                            / USDT
                        </AppText>
                    ) : null}
                    {showPerpetualTag ? (
                        <View style={styles.badge} className="bg-[--color-bg-perpetual-t16]">
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text-perpetual]"
                                style={{
                                    fontSize: proportionalFontScale(11),
                                    lineHeight: proportionalFontScale(14),
                                }}
                            >
                                {t('trade_pricelist_subtab_perpetual')}
                            </AppText>
                        </View>
                    ) : null}
                </View>
                {subtitleText ? (
                    <HighlightLabel
                        text={subtitleText}
                        keyword={keyword}
                        highlightColor={searchHighlightColor}
                        className="text-[--color-text-subtle]"
                        style={[styles.symbolText12, styles.symbolPrimaryText]}
                        numberOfLines={1}
                    />
                ) : null}
            </View>
        )
    }

    return (
        <View style={styles.row}>
            {activeCategory !== 'crypto' && 
                <Pressable
                    style={styles.favoriteWrap}
                    disabled={isFavoritePending}
                    onPress={() => onToggleFavorite(item, isFavorite)}
                >
                    <FavoriteIcon
                        isCheck={isFavorite}
                        fill={isFavorite ? '#FEAE2B' : forceDark ? '#000000' : undefined}
                        borderColor={isFavorite ? '#FEAE2B' : forceDark ? '#FFFFFF' : undefined}
                    />
                </Pressable>
            }
            <Pressable style={styles.content} onPress={() => onPressItem(
                countdownCtx?.enrichItemForNavigation?.(item) ?? item,
            )}>
                <View className="flex-row items-center" style={styles.left}>
                    <View style={styles.iconWrap}>
                        <Blurred3DBadge
                            src={item?.icons ?? item?.logo}
                            symbol={String(item?.symbol ?? '')}
                            product={product}
                            size={proportionalScale(32)}
                            containerSize={proportionalScale(32)}
                            circular
                        />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>{renderSymbolBlock()}</View>
                </View>

                <View style={styles.right}>
                    {showOpeningCountdown ? (
                        <OpeningCountdown targetTimestamp={gateOpenTime} />
                    ) : (
                        <>
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text]"
                                style={{
                                    fontSize: proportionalFontScale(14),
                                    lineHeight: proportionalFontScale(20),
                                }}
                                useFontForAllLanguages
                            >
                                {priceText}
                            </AppText>
                            <AppText
                                fontFamily="medium"
                                style={{
                                    fontSize: proportionalFontScale(12),
                                    lineHeight: proportionalFontScale(16),
                                    color: changeColor,
                                }}
                                useFontForAllLanguages
                            >
                                {changeText}
                            </AppText>
                        </>
                    )}
                </View>
            </Pressable>
        </View>
    )
})

export default ContractPickerListRow
