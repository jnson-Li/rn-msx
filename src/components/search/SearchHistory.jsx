import React from 'react'
import { View, Pressable, ScrollView } from 'react-native'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { jsTheme } from '@/theme/jstheme'
import AppText from '@/components/AppText'

import SearchHistoryDelete from '@/assets/icon/search/SearchHistoryDelete'
const SearchHistory = ({ history, onSelect, onClear }) => {
    const theme = useSelector((state) => state.user.theme)
    const colors = jsTheme[theme]
    const { t } = useTranslation()

    if (!history || history.length === 0) return null

    return (
        <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
            <View
                style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 12,
                }}
            >
                <AppText
                    style={{ fontSize: 16, fontWeight: '600', color: colors.colorText }}
                    fontFamily="semibold"
                >
                    {t('search_history')}
                </AppText>
                <Pressable hitSlop={8} onPress={onClear}>
                    <SearchHistoryDelete />
                </Pressable>
            </View>
            <View
                style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    gap: 8,
                    maxHeight: 68,
                    overflow: 'hidden',
                }}
            >
                {history.map((keyword, index) => (
                    <Pressable
                        key={`${keyword}-${index}`}
                        onPress={() => onSelect(keyword)}
                        style={{
                            paddingHorizontal: 12,
                            paddingVertical: 6,
                            borderRadius: 16,
                            backgroundColor: colors.colorBackgroundPrimary50,
                        }}
                    >
                        <AppText
                            style={{ fontSize: 13, color: colors.colorText }}
                            fontFamily="regular"
                            useFontForAllLanguages
                        >
                            {keyword}
                        </AppText>
                    </Pressable>
                ))}
            </View>
        </View>
    )
}

export default SearchHistory
