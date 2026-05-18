import React, { memo } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import AppText from '@/components/AppText'
import Blurred3DBadge from '@/components/Blurred3DImage'
import FavoriteIcon from '@/assets/icon/FavoriteIcon'
import { formatMarketCryptoSpotBaseSymbol } from '@/utils/marketCryptoSpotSymbol'
import { truncateDecimalTrimZero } from '@/utils/utils.js'
import { proportionalFontScale, proportionalScale, proportionalVerticalScale } from '@/utils/size-matters'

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
        paddingRight: proportionalScale(12),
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

function getDisplaySymbol(item, language) {
    const product = Number(item?.product ?? item?.favoriteType ?? item?.type)
    const symbol = String(item?.symbol ?? '')

    if (product === 1) {
        if (language === 'zh' && item?.nameZh) return item.nameZh
        return `${formatMarketCryptoSpotBaseSymbol(symbol)}.M`
    }

    return symbol
}

function getSelectionSuffix(item) {
    const product = Number(item?.product ?? item?.favoriteType ?? item?.type)
    return product === 1 ? '/ USDT' : null
}

function getTagText(item) {
    const product = Number(item?.product ?? item?.favoriteType ?? item?.type)
    return product === 1 ? null : 'Perp'
}

const ContractPickerListRow = memo(function ContractPickerListRow({
    item,
    language,
    onPressItem,
    onToggleFavorite,
    forceDark = false,
}) {
    const isFavorite = item?.is_favorite === 1 || item?.isFavorite === 1 || item?.isFavorite === true
    const price = Number(item?.price ?? item?.lastPrice ?? 0)
    const changePct = Number(item?.todaysChangePerc ?? item?.changePct ?? 0)
    const pricePrecision = Number(item?.pricePrecision ?? 2)
    const displaySymbol = getDisplaySymbol(item, language)
    const suffix = getSelectionSuffix(item)
    const tagText = getTagText(item)

    return (
        <View style={styles.row}>
            <Pressable style={styles.favoriteWrap} onPress={() => onToggleFavorite(item, isFavorite)}>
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
                            src={item?.icon ?? item?.logo}
                            symbol={String(item?.symbol ?? '')}
                            product={Number(item?.product ?? item?.favoriteType ?? item?.type)}
                            size={proportionalScale(32)}
                            containerSize={proportionalScale(32)}
                            circular
                        />
                    </View>
                    <View style={{ flex: 1 }}>
                        <View className="flex-row items-center">
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text]"
                                style={{
                                    fontSize: proportionalFontScale(14),
                                    lineHeight: proportionalFontScale(20),
                                }}
                                useFontForAllLanguages
                            >
                                {displaySymbol}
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
                            {tagText ? (
                                <View style={styles.badge} className="bg-[--color-bg-perpetual-t16]">
                                    <AppText
                                        fontFamily="medium"
                                        className="text-[--color-text-perpetual]"
                                        style={{
                                            fontSize: proportionalFontScale(11),
                                            lineHeight: proportionalFontScale(14),
                                        }}
                                    >
                                        {tagText}
                                    </AppText>
                                </View>
                            ) : null}
                        </View>
                        {language === 'zh' && item?.nameZh && Number(item?.product ?? 0) === 1 ? (
                            <AppText
                                className="text-[--color-text-subtle]"
                                style={{
                                    fontSize: proportionalFontScale(12),
                                    lineHeight: proportionalFontScale(16),
                                }}
                                useFontForAllLanguages
                            >
                                {String(item?.symbol ?? '')}
                            </AppText>
                        ) : null}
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
                        className={
                            changePct > 0
                                ? 'text-[--color-text-up]'
                                : changePct < 0
                                  ? 'text-[--color-text-down]'
                                  : 'text-[--color-text-subtle]'
                        }
                        style={{
                            fontSize: proportionalFontScale(12),
                            lineHeight: proportionalFontScale(16),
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

