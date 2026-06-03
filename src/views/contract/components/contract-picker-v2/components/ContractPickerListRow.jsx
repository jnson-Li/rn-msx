import React, { memo } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import AppText from '@/components/AppText'
import Blurred3DBadge from '@/components/Blurred3DImage'
import FavoriteIcon from '@/assets/icon/FavoriteIcon'
import { formatMarketCryptoSpotBaseSymbol } from '@/utils/marketCryptoSpotSymbol'
import { truncateDecimalTrimZero } from '@/utils/utils.js'
import { jsTheme } from '@/theme/jstheme'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const CHINESE_NAME_MAX_WIDTH = 7

const getCharacterDisplayWidth = (character) => {
    const codePoint = character.codePointAt(0) ?? 0

    if (
        (codePoint >= 0x1100 && codePoint <= 0x11ff) ||
        (codePoint >= 0x2e80 && codePoint <= 0xa4cf) ||
        (codePoint >= 0xac00 && codePoint <= 0xd7a3) ||
        (codePoint >= 0xf900 && codePoint <= 0xfaff) ||
        (codePoint >= 0xfe10 && codePoint <= 0xfe19) ||
        (codePoint >= 0xfe30 && codePoint <= 0xfe6f) ||
        (codePoint >= 0xff00 && codePoint <= 0xff60) ||
        (codePoint >= 0xffe0 && codePoint <= 0xffe6)
    ) {
        return 1
    }

    return 0.5
}

/** 与行情 MarketList 一致：超长名称按显示宽度截断为 ... */
const truncateByChineseCharacterWidth = (value, maxWidth = CHINESE_NAME_MAX_WIDTH) => {
    if (!value) return value

    let width = 0
    let result = ''

    for (const character of Array.from(value)) {
        const nextWidth = width + getCharacterDisplayWidth(character)

        if (nextWidth > maxWidth) {
            return `${result}...`
        }

        width = nextWidth
        result += character
    }

    return value
}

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
    symbolNameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        minWidth: 0,
    },
    symbolPrimaryText: {
        flexShrink: 1,
        minWidth: 0,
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

function getItemProduct(item) {
    return Number(item?.product ?? item?.favoriteType ?? item?.type)
}

/** 与行情页 MarketList 一致：现货·数字货币列表按 category 区分展示 */
function isCryptoSpotCategory(activeCategory) {
    return activeCategory === 'crypto'
}

/** 合约 RWA：NVDA → NVDAUSDT（已带 USDT 则不重复拼接） */
function formatRwaFuturesDisplaySymbol(symbol) {
    const normalized = String(symbol ?? '')
        .replace(/\.M$/i, '')
        .trim()
    if (!normalized) return ''
    if (/USDT$/i.test(normalized)) return normalized
    return `${normalized}USDT`
}

function getDisplaySymbol(item, language, activeCategory) {
    const product = getItemProduct(item)
    const symbol = String(item?.symbol ?? '')

    if (isCryptoSpotCategory(activeCategory)) {
        if (product === 1) {
            if (language === 'zh' && item?.nameZh) return item.nameZh
            return `${formatMarketCryptoSpotBaseSymbol(symbol)}.M`
        }
        if (product === 3) {
            return formatMarketCryptoSpotBaseSymbol(symbol)
        }
    }

    // 自选-全部 里的 RWA 合约同样需要显示为 NVDAUSDT，不能只在 rwa_futures 分类里补尾巴。
    if (product === 2) {
        return formatRwaFuturesDisplaySymbol(symbol)
    }

    if (product === 1) {
        if (language === 'zh' && item?.nameZh) return item.nameZh
        return `${formatMarketCryptoSpotBaseSymbol(symbol)}.M`
    }

    return symbol
}

function getSelectionSuffix(item, activeCategory) {
    const product = getItemProduct(item)
    if (isCryptoSpotCategory(activeCategory) && (product === 1 || product === 3)) {
        return '/ USDT'
    }
    return product === 1 ? '/ USDT' : null
}

function shouldShowPerpetualTag(item, activeCategory) {
    const product = getItemProduct(item)
    if (isCryptoSpotCategory(activeCategory) && product === 3) {
        return false
    }
    return product !== 1
}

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

const ContractPickerListRow = memo(function ContractPickerListRow({
    item,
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
    const price = Number(item?.price ?? item?.lastPrice ?? 0)
    const changePct = Number(item?.todaysChangePerc ?? item?.changePct ?? 0)
    const changeColor =
        changePct > 0
            ? priceColorConfig?.upColor || '#00C805'
            : changePct < 0
              ? priceColorConfig?.downColor || '#FF5000'
              : jsTheme[theme].colorTextSubtle
    const pricePrecision = Number(item?.pricePrecision ?? 2)
    const product = getItemProduct(item)
    const rawDisplaySymbol = getDisplaySymbol(item, language, activeCategory)
    const displaySymbol =
        product === 1 && language === 'zh' && item?.nameZh
            ? truncateByChineseCharacterWidth(item.nameZh)
            : rawDisplaySymbol
    const suffix = getSelectionSuffix(item, activeCategory)
    const showPerpetualTag = shouldShowPerpetualTag(item, activeCategory)
    const isRwaSpotZhName = product === 1 && language === 'zh' && item?.nameZh
    const highlightedDisplaySymbol = renderHighlightedText(
        displaySymbol,
        keyword,
        searchHighlightColor,
    )
    const highlightedSecondarySymbol = renderHighlightedText(
        `${formatMarketCryptoSpotBaseSymbol(String(item?.symbol ?? ''))}.M`,
        keyword,
        searchHighlightColor,
    )
    // console.log('item>>>>>>>>>>>>>>', JSON.stringify(item, null, 2))
    return (
        <View style={styles.row}>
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
            <Pressable style={styles.content} onPress={() => onPressItem(item)}>
                <View className="flex-row items-center" style={styles.left}>
                    <View style={styles.iconWrap}>
                        <Blurred3DBadge
                            src={item?.icons ?? item?.logo}
                            symbol={String(item?.symbol ?? '')}
                            product={Number(item?.product ?? item?.favoriteType ?? item?.type)}
                            size={proportionalScale(32)}
                            containerSize={proportionalScale(32)}
                            circular
                        />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                        {isRwaSpotZhName ? (
                            <View>
                                <View style={styles.symbolNameRow}>
                                    <AppText
                                        fontFamily="medium"
                                        className="text-[--color-text]"
                                        style={[
                                            styles.symbolPrimaryText,
                                            {
                                                fontSize: proportionalFontScale(14),
                                                lineHeight: proportionalFontScale(20),
                                            },
                                        ]}
                                        numberOfLines={1}
                                        ellipsizeMode="tail"
                                        useFontForAllLanguages
                                    >
                                        {highlightedDisplaySymbol}
                                    </AppText>
                                    {suffix ? (
                                        <AppText
                                            fontFamily="medium"
                                            className="ml-1 text-[--color-text-subtle]"
                                            style={{
                                                fontSize: proportionalFontScale(12),
                                                lineHeight: proportionalFontScale(16),
                                            }}
                                        >
                                            {suffix}
                                        </AppText>
                                    ) : null}
                                </View>
                                <AppText
                                    className="text-[--color-text-subtle]"
                                    style={{
                                        fontSize: proportionalFontScale(12),
                                        lineHeight: proportionalFontScale(16),
                                    }}
                                    numberOfLines={1}
                                    ellipsizeMode="tail"
                                    useFontForAllLanguages
                                >
                                    {highlightedSecondarySymbol}
                                </AppText>
                            </View>
                        ) : (
                            <View style={styles.symbolNameRow}>
                                <AppText
                                    fontFamily="medium"
                                    className="text-[--color-text]"
                                    style={[
                                        styles.symbolPrimaryText,
                                        {
                                            fontSize: proportionalFontScale(14),
                                            lineHeight: proportionalFontScale(20),
                                        },
                                    ]}
                                    numberOfLines={1}
                                    ellipsizeMode="tail"
                                    useFontForAllLanguages
                                >
                                    {highlightedDisplaySymbol}
                                </AppText>
                                {suffix ? (
                                    <AppText
                                        fontFamily="medium"
                                        className="ml-1 text-[--color-text-subtle]"
                                        style={{
                                            fontSize: proportionalFontScale(12),
                                            lineHeight: proportionalFontScale(16),
                                        }}
                                    >
                                        {suffix}
                                    </AppText>
                                ) : null}
                                {showPerpetualTag ? (
                                    <View
                                        style={styles.badge}
                                        className="bg-[--color-bg-perpetual-t16]"
                                    >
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
                        )}
                    </View>
                </View>

                <View style={styles.right}>
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text]"
                        style={{
                            fontSize: proportionalFontScale(14),
                            lineHeight: proportionalFontScale(20),
                        }}
                        useFontForAllLanguages
                    >
                        {'$' + truncateDecimalTrimZero(price, pricePrecision)}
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
                        {`${changePct > 0 ? '+' : ''}${truncateDecimalTrimZero(changePct, 2)}%`}
                    </AppText>
                </View>
            </Pressable>
        </View>
    )
})

export default ContractPickerListRow
