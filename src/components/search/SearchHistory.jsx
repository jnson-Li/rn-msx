import React from 'react'
import { View, Text, TouchableOpacity, ScrollView } from 'react-native'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { jsTheme } from '@/theme/jstheme'

import SearchHistoryDelete from '@/assets/icon/search/SearchHistoryDelete'
const SearchHistory = ({ history, onSelect, onClear }) => {
    const theme = useSelector((state) => state.user.theme)
    const colors = jsTheme[theme]
    const { t } = useTranslation()

    if (!history || history.length === 0) return null

    return (
        <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: colors.colorText }}>
                    {t('search_history')}
                </Text>
                <TouchableOpacity hitSlop={8} onPress={onClear}>
                    <SearchHistoryDelete />
                </TouchableOpacity>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {history.map((keyword, index) => (
                    <TouchableOpacity
                        key={`${keyword}-${index}`}
                        activeOpacity={0.7}
                        onPress={() => onSelect(keyword)}
                        style={{
                            paddingHorizontal: 12,
                            paddingVertical: 6,
                            borderRadius: 16,
                            backgroundColor: colors.colorBackgroundPrimary50,
                        }}
                    >
                        <Text style={{ fontSize: 13, color: colors.colorText }}>{keyword}</Text>
                    </TouchableOpacity>
                ))}
            </View>
        </View>
    )
}

export default SearchHistory
