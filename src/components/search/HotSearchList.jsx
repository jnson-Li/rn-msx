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
    const changeColor =
        item.change > 0 ? colors.colorTextUp : item.change < 0 ? colors.colorTextDown : colors.colorTextSubtle
    const changeText =
        item.change > 0 ? `+${item.change.toFixed(2)}%` : item.change < 0 ? `${item.change.toFixed(2)}%` : '0.00%'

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

            <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.colorText }}>
                    {item.symbol}
                    <Text style={{ fontSize: 12, fontWeight: '400', color: colors.colorTextSubtle }}>
                        {' '}
                        /{item.quote}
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
                    borderColor={item.isFavorite ? colors.colorTextWarning : colors.colorIconSubtleWeak}
                    fillColor={item.isFavorite ? colors.colorTextWarning : 'transparent'}
                />
            </TouchableOpacity>
        </TouchableOpacity>
    )
}

const HotSearchList = ({ data, onItemPress, onToggleFavorite }) => {
    const theme = useSelector((state) => state.user.theme)
    const colors = jsTheme[theme]
    const { t } = useTranslation()

    return (
        <View style={{ flex: 1 }}>
            <Text
                style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: colors.colorText,
                    paddingHorizontal: 16,
                    paddingTop: 16,
                    paddingBottom: 12,
                }}
            >
                {t('search_hot_search')}
            </Text>
            <FlatList
                data={data}
                keyExtractor={(item) => item.id}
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
        </View>
    )
}

export default HotSearchList
