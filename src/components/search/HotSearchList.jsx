import React from 'react'
import { View, Pressable, FlatList } from 'react-native'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { jsTheme } from '@/theme/jstheme'
import AppText from '@/components/AppText'
import Blurred3DBadge from '@/components/Blurred3DImage'
import FavoriteCheck from '@/assets/icon/search/FavoriteCheck'
import FavoriteUnCheck from '@/assets/icon/search/FavoriteUnCheck'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const RANK_COLORS = ['#FF5000', '#FF8C00', '#FFB800']

const HotSearchItem = ({ item, index, onPress, onToggleFavorite, showFavorite = true }) => {
    const theme = useSelector((state) => state.user.theme)
    const colors = jsTheme[theme]
    const rankNum = index + 1
    const rankColor = index < 3 ? RANK_COLORS[index] : colors.colorTextSubtle
    const change = item.chg_pct ?? 0
    const changeColor =
        change > 0 ? colors.colorTextUp : change < 0 ? colors.colorTextDown : colors.colorTextSubtle
    const changeText =
        change > 0 ? `+${change.toFixed(2)}%` : change < 0 ? `${change.toFixed(2)}%` : '0.00%'
    const quote = item.sub_symbol || 'USDT'
    const product = item.product ?? 1

    const scaleUp = (size) => proportionalScale(size)
    const scaleUpVertical = (size) => proportionalVerticalScale(size)
    const scaleUpFont = (size) => proportionalFontScale(size)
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
                className="items-center justify-center bg-[--color-background-primary100]"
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
                    size={22}
                />
            </View>

            <View style={{ flex: 1, marginLeft: 12 }}>
                <View
                    style={{
                        fontSize: 14,
                        fontWeight: '600',
                        color: colors.colorText,
                        display: 'flex',
                        flexDirection: 'row',
                        alignItems: 'center',
                    }}
                >
                    <AppText
                        className="font-medium text-[--color-text]"
                        fontFamily="medium"
                        useFontForAllLanguages
                    >
                        {item.symbol}
                    </AppText>
                    <AppText
                        style={{
                            fontSize: scaleUpFont(12),
                            fontWeight: '400',
                            color: colors.colorTextSubtle,
                        }}
                        fontFamily="regular"
                        useFontForAllLanguages
                    >
                        {' '}
                        / {quote}
                    </AppText>
                </View>
            </View>

            <View style={{ alignItems: 'flex-end', marginRight: showFavorite ? 12 : 0 }}>
                <AppText
                    style={{ fontSize: 14, fontWeight: '500', color: colors.colorText }}
                    fontFamily="medium"
                    useFontForAllLanguages
                >
                    ${item.price}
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
