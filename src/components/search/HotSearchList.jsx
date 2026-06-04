import React from 'react'
import { View, Pressable, FlatList, StyleSheet } from 'react-native'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { jsTheme } from '@/theme/jstheme'
import AppText from '@/components/AppText'
import Blurred3DBadge from '@/components/Blurred3DImage'
import { proportionalFontScale, proportionalScale } from '@/utils/size-matters'
import { formatNumberWithCommasFixed2 } from '@/utils/utils'
import FavoriteIcon from '@/assets/icon/FavoriteIcon'
import {
    getItemProduct,
    getMarketRowPrimarySymbol,
    getMarketRowSubtitle,
    shouldShowMarketRowPerpetualTag,
    shouldShowMarketRowUsdtSuffix,
    usesMarketRowStackedSymbolLayout,
} from '@/utils/marketRowSymbolDisplay'

const RANK_COLORS = ['#FF5000', '#FF8C00', '#FFB800']

const scaleUpFont = (size) => proportionalFontScale(size)
const scaleUp = (size) => proportionalScale(size)

const resolveHotActiveCategoryKey = (item) => {
    if (item?.__hotCategory === 'crypto') return 'crypto'
    return 'all'
}

const styles = StyleSheet.create({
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
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(20),
    },
    symbolText12: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(16),
    },
    suffixText: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(20),
    },
    badge: {
        marginLeft: scaleUp(6),
        paddingHorizontal: scaleUp(5),
        paddingVertical: scaleUp(2),
        borderRadius: scaleUp(4),
    },
})

const HotSearchItem = ({ item, index, onPress, onToggleFavorite, showFavorite = true }) => {
    const { theme, priceColorConfig } = useSelector((state) => state.user)
    const { i18n, t } = useTranslation()
    const language = i18n.resolvedLanguage ?? i18n.language
    const colors = jsTheme[theme]
    const rankNum = index + 1
    const rankColor = index < 3 ? RANK_COLORS[index] : colors.colorTextSubtle
    const change = item.chg_pct ?? 0
    const changeColor =
        change > 0
            ? priceColorConfig?.upColor || colors.colorTextUp
            : change < 0
              ? priceColorConfig?.downColor || colors.colorTextDown
              : colors.colorTextSubtle
    const changeText =
        change > 0 ? `+${change.toFixed(2)}%` : change < 0 ? `${change.toFixed(2)}%` : '0.00%'
    const product = getItemProduct({ ...item, product: item.product ?? 1 })
    const symbolItem = { ...item, product }
    const activeCategoryKey = resolveHotActiveCategoryKey(item)
    const primarySymbol = getMarketRowPrimarySymbol(symbolItem, activeCategoryKey)
    const subtitleText = getMarketRowSubtitle(symbolItem, language)
    const showUsdtSuffix = shouldShowMarketRowUsdtSuffix(symbolItem, activeCategoryKey)
    const showPerpetualTag = shouldShowMarketRowPerpetualTag(symbolItem, activeCategoryKey)
    const useStackedLayout = usesMarketRowStackedSymbolLayout(symbolItem)

    const renderSymbolBlock = () => {
        if (!useStackedLayout) {
            return (
                <AppText
                    style={[styles.symbolText, styles.symbolPrimaryText]}
                    className="font-medium text-[--color-text]"
                    fontFamily="medium"
                    numberOfLines={1}
                    ellipsizeMode="tail"
                    useFontForAllLanguages
                >
                    {String(item.symbol ?? '')}
                </AppText>
            )
        }

        return (
            <View style={styles.symbolStack} className="flex flex-col justify-start gap-1">
                <View style={styles.symbolNameRow}>
                    <AppText
                        style={[styles.symbolText, styles.symbolPrimaryText]}
                        className="font-medium text-[--color-text]"
                        fontFamily="medium"
                        numberOfLines={1}
                        ellipsizeMode="tail"
                        useFontForAllLanguages
                    >
                        {primarySymbol}
                    </AppText>
                    {showUsdtSuffix ? (
                        <AppText
                            style={styles.suffixText}
                            className="font-[500] ml-1 text-[--color-text-subtle]"
                            fontFamily="medium"
                            useFontForAllLanguages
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
                                    fontSize: scaleUpFont(11),
                                    lineHeight: scaleUpFont(14),
                                }}
                            >
                                {t('trade_pricelist_subtab_perpetual')}
                            </AppText>
                        </View>
                    ) : null}
                </View>
                {subtitleText ? (
                    <AppText
                        style={[styles.symbolText12, styles.symbolPrimaryText]}
                        className="font-medium text-[--color-text-subtle]"
                        fontFamily="medium"
                        numberOfLines={1}
                        ellipsizeMode="tail"
                        useFontForAllLanguages
                    >
                        {subtitleText}
                    </AppText>
                ) : null}
            </View>
        )
    }

    return (
        <Pressable
            onPress={() => onPress?.(item)}
            style={{
                flexDirection: 'row',
                alignItems: 'center',
                minHeight: 60,
                paddingVertical: 8,
                paddingHorizontal: 16,
            }}
        >
            <AppText
                style={{
                    width: 24,
                    fontSize: 14,
                    fontWeight: index < 3 ? '700' : '400',
                    color: rankColor,
                    textAlign: 'center',
                }}
                fontFamily={index < 3 ? 'bold' : 'regular'}
            >
                {rankNum}
            </AppText>

            <View
                className="items-center justify-center"
                style={{
                    width: 32,
                    height: 32,
                    borderRadius: 999,
                    overflow: 'visible',
                    marginLeft: 12,
                }}
            >
                <Blurred3DBadge
                    src={item.icons}
                    symbol={item.symbol}
                    product={product}
                    containerSize={30}
                    size={30}
                    circular
                />
            </View>

            <View style={{ flex: 1, marginLeft: 12, minWidth: 0 }}>{renderSymbolBlock()}</View>

            <View style={{ alignItems: 'flex-end', marginRight: showFavorite ? 12 : 0 }}>
                <AppText
                    style={{ fontSize: 14, fontWeight: '500', color: colors.colorText }}
                    fontFamily="medium"
                    useFontForAllLanguages
                >
                    ${formatNumberWithCommasFixed2(item.price, '--')}
                </AppText>
                <AppText
                    style={{ fontSize: 12, color: changeColor, marginTop: 2 }}
                    fontFamily="regular"
                    useFontForAllLanguages
                >
                    {changeText}
                </AppText>
            </View>

            {showFavorite ? (
                <Pressable hitSlop={8} onPress={() => onToggleFavorite?.(item)}>
                    <FavoriteIcon isCheck={item.is_collect === 1} />
                </Pressable>
            ) : null}
        </Pressable>
    )
}

const HotSearchList = ({
    data,
    onItemPress,
    onToggleFavorite,
    ListHeaderComponent,
    showFavorite = true,
}) => {
    const theme = useSelector((state) => state.user.theme)
    const colors = jsTheme[theme]
    const { t } = useTranslation()

    if (!data || data.length === 0) return ListHeaderComponent || null

    return (
        <FlatList
            data={data}
            keyExtractor={(item, index) => `${item.symbol}-${index}`}
            ListHeaderComponent={
                <>
                    {ListHeaderComponent}
                    <AppText
                        style={{
                            fontSize: 16,
                            fontWeight: '600',
                            color: colors.colorText,
                            paddingHorizontal: 16,
                            paddingTop: 20,
                            paddingBottom: 12,
                        }}
                        fontFamily="semibold"
                    >
                        {t('search_hot_search')}
                    </AppText>
                </>
            }
            renderItem={({ item, index }) => (
                <HotSearchItem
                    item={item}
                    index={index}
                    onPress={onItemPress}
                    onToggleFavorite={onToggleFavorite}
                    showFavorite={showFavorite}
                />
            )}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 20 }}
        />
    )
}

export default HotSearchList
