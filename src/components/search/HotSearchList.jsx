import React from 'react'
import { View, Text, TouchableOpacity, FlatList } from 'react-native'
import { Image } from 'expo-image'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { jsTheme } from '@/theme/jstheme'
import FavoriteIcon from '@/assets/icon/FavoriteIcon'

const RANK_COLORS = ['#FF5000', '#FF8C00', '#FFB800']

const HotSearchItem = ({ item, index, onPress, onToggleFavorite }) => {
    const theme = useSelector((state) => state.user.theme)
    const colors = jsTheme[theme]
    const rankNum = index + 1
    const rankColor = index < 3 ? RANK_COLORS[index] : colors.colorTextSubtle
    const change = item.chg_pct ?? 0
    const changeColor = change > 0 ? colors.colorTextUp : change < 0 ? colors.colorTextDown : colors.colorTextSubtle
    const changeText = change > 0 ? `+${change.toFixed(2)}%` : change < 0 ? `${change.toFixed(2)}%` : '0.00%'
    const quote = item.sub_symbol || 'USDT'

    return (
        <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => onPress?.(item)}
            style={{ flexDirection: 'row', alignItems: 'center', height: 60, paddingHorizontal: 16 }}
        >
            <Text
                style={{
                    width: 24,
                    fontSize: 14,
                    fontWeight: index < 3 ? '700' : '400',
                    color: rankColor,
                    textAlign: 'center',
                }}
            >
                {rankNum}
            </Text>

            {item.icon ? (
                <Image
                    source={{ uri: item.icon }}
                    style={{
                        width: 36,
                        height: 36,
                        borderRadius: 18,
                        marginLeft: 12,
                        backgroundColor: colors.colorBackgroundPrimary50,
                    }}
                />
            ) : (
                <View
                    style={{
                        width: 36,
                        height: 36,
                        borderRadius: 18,
                        marginLeft: 12,
                        backgroundColor: colors.colorBackgroundPrimary50,
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                >
                    <Text style={{ fontSize: 12, fontWeight: '600', color: colors.colorTextSubtle }}>
                        {item.symbol?.charAt(0)}
                    </Text>
                </View>
            )}

            <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.colorText }}>
                    {item.symbol}
                    <Text style={{ fontSize: 12, fontWeight: '400', color: colors.colorTextSubtle }}>
                        {' '}/{quote}
                    </Text>
                </Text>
            </View>

            <View style={{ alignItems: 'flex-end', marginRight: 12 }}>
                <Text style={{ fontSize: 14, fontWeight: '500', color: colors.colorText }}>
                    ${item.price}
                </Text>
                <Text style={{ fontSize: 12, color: changeColor, marginTop: 2 }}>
                    {changeText}
                </Text>
            </View>

            <TouchableOpacity hitSlop={8} onPress={() => onToggleFavorite?.(item)}>
                <FavoriteIcon
                    size={18}
                    borderColor={item.is_collect === 1 ? colors.colorTextWarning : colors.colorIconSubtleWeak}
                    fillColor={item.is_collect === 1 ? colors.colorTextWarning : 'transparent'}
                />
            </TouchableOpacity>
        </TouchableOpacity>
    )
}

const HotSearchList = ({ data, onItemPress, onToggleFavorite, ListHeaderComponent }) => {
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
                    <Text
                        style={{
                            fontSize: 16,
                            fontWeight: '600',
                            color: colors.colorText,
                            paddingHorizontal: 16,
                            paddingTop: 20,
                            paddingBottom: 12,
                        }}
                    >
                        {t('search_hot_search')}
                    </Text>
                </>
            }
            renderItem={({ item, index }) => (
                <HotSearchItem
                    item={item}
                    index={index}
                    onPress={onItemPress}
                    onToggleFavorite={onToggleFavorite}
                />
            )}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 20 }}
        />
    )
}

export default HotSearchList
