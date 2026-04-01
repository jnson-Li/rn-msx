import React, { useState, useMemo } from 'react'
import { View, Text, TouchableOpacity, ScrollView } from 'react-native'
import { Image } from 'expo-image'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { jsTheme } from '@/theme/jstheme'
import FavoriteIcon from '@/assets/icon/FavoriteIcon'
import { SEARCH_CATEGORIES } from './mockData'

const HighlightText = ({ text, keyword, style, highlightColor }) => {
    if (!keyword || !text) return <Text style={style}>{text}</Text>

    const regex = new RegExp(`(${keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi')
    const parts = text.split(regex)

    return (
        <Text style={style}>
            {parts.map((part, i) =>
                regex.test(part) ? (
                    <Text key={i} style={{ color: highlightColor }}>
                        {part}
                    </Text>
                ) : (
                    part
                ),
            )}
        </Text>
    )
}

const CategoryTab = ({ tabs, activeKey, onTabChange }) => {
    const theme = useSelector((state) => state.user.theme)
    const colors = jsTheme[theme]

    return (
        <View style={{ flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12, gap: 8 }}>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}
                style={{ flexGrow: 0 }}
            >
                {tabs.map((tab) => {
                    const isActive = tab.key === activeKey
                    return (
                        <TouchableOpacity
                            key={tab.key}
                            activeOpacity={0.7}
                            onPress={() => onTabChange(tab.key)}
                            style={{
                                paddingHorizontal: 16,
                                height: 32,
                                justifyContent: 'center',
                                alignItems: 'center',
                                borderRadius: 16,
                                backgroundColor: isActive ? colors.btnBgColor : colors.colorBackgroundPrimary50,
                            }}
                        >
                            <Text
                                style={{
                                    fontSize: 13,
                                    fontWeight: isActive ? '600' : '400',
                                    color: isActive ? colors.colorTextHigh : colors.colorTextSubtle,
                                }}
                            >
                                {tab.label}
                            </Text>
                        </TouchableOpacity>
                    )
                })}
            </ScrollView>
        </View>
    )
}

const TradingItem = ({ item, keyword, onPress, onToggleFavorite }) => {
    const theme = useSelector((state) => state.user.theme)
    const colors = jsTheme[theme]
    const changeColor =
        item.change > 0 ? colors.colorTextUp : item.change < 0 ? colors.colorTextDown : colors.colorTextSubtle
    const changeText =
        item.change > 0 ? `+${item.change.toFixed(2)}%` : item.change < 0 ? `${item.change.toFixed(2)}%` : '0.00%'

    return (
        <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => onPress?.(item)}
            style={{
                flexDirection: 'row',
                alignItems: 'center',
                height: 56,
                paddingHorizontal: 16,
            }}
        >
            <Image
                source={{ uri: item.icon }}
                style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    backgroundColor: colors.colorBackgroundPrimary50,
                }}
            />
            <View style={{ flex: 1, marginLeft: 10 }}>
                <HighlightText
                    text={item.symbol}
                    keyword={keyword}
                    style={{ fontSize: 14, fontWeight: '600', color: colors.colorText }}
                    highlightColor={colors.colorTextGreenDeep}
                />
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

const ActivityItem = ({ item, keyword, onPress }) => {
    const theme = useSelector((state) => state.user.theme)
    const colors = jsTheme[theme]

    return (
        <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => onPress?.(item)}
            style={{ paddingHorizontal: 16, paddingVertical: 10 }}
        >
            <HighlightText
                text={item.title}
                keyword={keyword}
                style={{ fontSize: 14, fontWeight: '600', color: colors.colorText }}
                highlightColor={colors.colorTextGreenDeep}
            />
            <Text style={{ fontSize: 12, color: colors.colorTextSubtle, marginTop: 4 }}>
                {item.time}
            </Text>
            {item.description ? (
                <Text
                    style={{ fontSize: 12, color: colors.colorTextWeak, marginTop: 6 }}
                    numberOfLines={2}
                >
                    {item.description}
                </Text>
            ) : null}
        </TouchableOpacity>
    )
}

const CategorySection = ({ title, children, onViewMore }) => {
    const theme = useSelector((state) => state.user.theme)
    const colors = jsTheme[theme]
    const { t } = useTranslation()

    return (
        <View style={{ marginBottom: 8 }}>
            <Text
                style={{
                    fontSize: 14,
                    fontWeight: '600',
                    color: colors.colorText,
                    paddingHorizontal: 16,
                    paddingTop: 12,
                    paddingBottom: 8,
                }}
            >
                {title}
            </Text>
            {children}
            <TouchableOpacity
                activeOpacity={0.7}
                onPress={onViewMore}
                style={{
                    marginHorizontal: 16,
                    marginTop: 8,
                    marginBottom: 4,
                    paddingVertical: 10,
                    borderRadius: 8,
                    backgroundColor: colors.colorBackgroundPrimary50,
                    alignItems: 'center',
                }}
            >
                <Text style={{ fontSize: 13, color: colors.colorTextSubtle }}>{t('commonall_text_btn_view_more')}</Text>
            </TouchableOpacity>
        </View>
    )
}

const SearchResultList = ({
    searchText = '',
    searchResults,
    onItemPress,
    onToggleFavorite,
    onViewMore,
    onActivityPress,
}) => {
    const [activeTab, setActiveTab] = useState('all')

    const visibleSections = useMemo(() => {
        if (!searchResults) return []
        const allKeys = Object.keys(searchResults)
        if (activeTab === 'all') return allKeys
        return allKeys.filter((k) => k === activeTab)
    }, [activeTab, searchResults])

    if (!searchResults) return null

    return (
        <View style={{ flex: 1 }}>
            <CategoryTab tabs={SEARCH_CATEGORIES} activeKey={activeTab} onTabChange={setActiveTab} />
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
                {visibleSections.map((key) => {
                    const section = searchResults[key]
                    if (!section) return null
                    const isActivity = key === 'activity'

                    return (
                        <CategorySection
                            key={key}
                            title={section.title}
                            onViewMore={() => onViewMore?.(key)}
                        >
                            {section.items.map((item) =>
                                isActivity ? (
                                    <ActivityItem
                                        key={item.id}
                                        item={item}
                                        keyword={searchText}
                                        onPress={onActivityPress}
                                    />
                                ) : (
                                    <TradingItem
                                        key={item.id}
                                        item={item}
                                        keyword={searchText}
                                        onPress={onItemPress}
                                        onToggleFavorite={onToggleFavorite}
                                    />
                                ),
                            )}
                        </CategorySection>
                    )
                })}
            </ScrollView>
        </View>
    )
}

export default SearchResultList
