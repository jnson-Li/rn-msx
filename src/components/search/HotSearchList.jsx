import React from 'react'
import { View, Pressable, FlatList, StyleSheet } from 'react-native'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { jsTheme } from '@/theme/jstheme'
import AppText from '@/components/AppText'
import Blurred3DBadge from '@/components/Blurred3DImage'
import FavoriteCheck from '@/assets/icon/search/FavoriteCheck'
import FavoriteUnCheck from '@/assets/icon/search/FavoriteUnCheck'
import { proportionalFontScale } from '@/utils/size-matters'
import { formatNumberWithCommasFixed2 } from '@/utils/utils'

const RANK_COLORS = ['#FF5000', '#FF8C00', '#FFB800']
const CHINESE_NAME_MAX_WIDTH = 7

const scaleUpFont = (size) => proportionalFontScale(size)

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
    symbolNameRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
    },
    symbolText: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(20),
    },
    symbolText12: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(16),
    },
    contractTagText: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(16),
    },
})

const HotSearchItem = ({ item, index, onPress, onToggleFavorite, showFavorite = true }) => {
    const theme = useSelector((state) => state.user.theme)
    const { i18n } = useTranslation()
    const language = i18n.resolvedLanguage ?? i18n.language
    const colors = jsTheme[theme]
    const rankNum = index + 1
    const rankColor = index < 3 ? RANK_COLORS[index] : colors.colorTextSubtle
    const change = item.chg_pct ?? 0
    const changeColor =
        change > 0 ? colors.colorTextUp : change < 0 ? colors.colorTextDown : colors.colorTextSubtle
    const changeText =
        change > 0 ? `+${change.toFixed(2)}%` : change < 0 ? `${change.toFixed(2)}%` : '0.00%'
    const quote = 'USDT'
    const product = item.product ?? 1
    const displaySymbol = item.symbol
    const nameZhDisplay = truncateByChineseCharacterWidth(item.nameZh ?? item.name_zh ?? item.name)

    return (
        <Pressable
            onPress={() => onPress?.(item)}
            style={{
                flexDirection: 'row',
                alignItems: 'center',
                height: 60,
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
                className="items-center justify-center "
                style={{
                    width: 32,
                    height: 32,
                    borderRadius: 999,
                    overflow: 'visible',
                    marginLeft: 12,
                }}
            >
                <Blurred3DBadge
                    src={item.icon}
                    symbol={item.symbol}
                    product={product}
                    containerSize={30}
                    size={30}
                    circular
                />
            </View>

            <View style={{ flex: 1, marginLeft: 12 }}>
                {language !== 'zh' && (
                    <View className="flex flex-row items-center justify-start">
                        <AppText
                            style={styles.symbolText}
                            className="font-medium text-[--color-text]"
                            fontFamily="medium"
                            useFontForAllLanguages
                        >
                            {displaySymbol}
                        </AppText>
                        <AppText
                            style={styles.contractTagText}
                            className="text-center font-[500] ml-1 text-[--color-text-subtle]"
                            fontFamily="medium"
                            useFontForAllLanguages
                        >
                            / {quote}
                        </AppText>
                    </View>
                )}
                {language === 'zh' && (
                    <View className="flex flex-col justify-start gap-1">
                        <View style={styles.symbolNameRow}>
                            <AppText
                                style={styles.symbolText}
                                className="font-medium text-[--color-text]"
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                {nameZhDisplay}
                            </AppText>
                            <AppText
                                style={styles.contractTagText}
                                className="text-center font-[500] ml-1 text-[--color-text-subtle]"
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                / {quote}
                            </AppText>
                        </View>
                        <View className="flex flex-row items-start justify-start">
                            <AppText
                                style={styles.symbolText12}
                                className="font-medium text-[--color-text-subtle]"
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                {displaySymbol}
                            </AppText>
                        </View>
                    </View>
                )}
            </View>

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
                    {item.is_collect === 1 ? (
                        <FavoriteCheck size={18} fillColor={colors.colorTextWarning} />
                    ) : (
                        <FavoriteUnCheck size={18} fillColor={colors.colorTextWarning} />
                    )}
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
