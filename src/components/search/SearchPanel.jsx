import React, { useState, useCallback, useEffect, useRef } from 'react'
import { View, TextInput, Text, TouchableOpacity, Keyboard, Modal } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { jsTheme } from '@/theme/jstheme'
import Icon from '@/components/Icon'
import HotSearchList from './HotSearchList'
import SearchResultList from './SearchResultList'
import SearchSkeleton from './SearchSkeleton'
import { HOT_SEARCH_LIST, SEARCH_RESULTS } from './mockData'

const SEARCH_DELAY = 400

const SearchPanel = ({
    visible,
    onClose,
    placeholder = '🔥 SOL new listing',
    onItemPress,
    onActivityPress,
    onViewMore,
}) => {
    const insets = useSafeAreaInsets()
    const theme = useSelector((state) => state.user.theme)
    const colors = jsTheme[theme]
    const { t } = useTranslation()
    const inputRef = useRef(null)

    const [searchText, setSearchText] = useState('')
    const [loading, setLoading] = useState(true)
    const [hotList, setHotList] = useState([])
    const [searchResults, setSearchResults] = useState(null)

    useEffect(() => {
        if (visible) {
            setLoading(true)
            const timer = setTimeout(() => {
                setHotList(HOT_SEARCH_LIST)
                setLoading(false)
            }, 600)
            return () => clearTimeout(timer)
        } else {
            setSearchText('')
            setSearchResults(null)
            setHotList([])
        }
    }, [visible])

    useEffect(() => {
        if (!searchText.trim()) {
            setSearchResults(null)
            return
        }
        setLoading(true)
        const timer = setTimeout(() => {
            setSearchResults(SEARCH_RESULTS)
            setLoading(false)
        }, SEARCH_DELAY)
        return () => clearTimeout(timer)
    }, [searchText])

    const handleToggleFavorite = useCallback((item) => {
        setHotList((prev) =>
            prev.map((it) => (it.id === item.id ? { ...it, isFavorite: !it.isFavorite } : it)),
        )
    }, [])

    const handleCancel = useCallback(() => {
        Keyboard.dismiss()
        setSearchText('')
        onClose?.()
    }, [onClose])

    const hasInput = searchText.trim().length > 0

    return (
        <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={handleCancel}>
            <View style={{ flex: 1, backgroundColor: colors.bgColor, paddingTop: insets.top, paddingBottom: insets.bottom }}>
                <View
                    style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingHorizontal: 16,
                        paddingVertical: 8,
                    }}
                >
                    <View
                        style={{
                            flex: 1,
                            flexDirection: 'row',
                            alignItems: 'center',
                            height: 38,
                            borderRadius: 19,
                            backgroundColor: colors.colorBackgroundPrimary50,
                            paddingHorizontal: 12,
                            borderWidth: 1,
                            borderColor: colors.colorBorderLine,
                        }}
                    >
                        <Icon size={16} className="text-[--color-text-subtle]" icon="&#xe620;" />
                        <TextInput
                            ref={inputRef}
                            value={searchText}
                            onChangeText={setSearchText}
                            placeholder={placeholder}
                            placeholderTextColor={colors.colorTextSubtleWeak}
                            autoFocus
                            style={{
                                flex: 1,
                                marginLeft: 8,
                                fontSize: 14,
                                color: colors.colorText,
                                padding: 0,
                            }}
                            returnKeyType="search"
                        />
                        {hasInput && (
                            <TouchableOpacity hitSlop={8} onPress={() => setSearchText('')}>
                                <Icon size={14} className="text-[--color-text-subtle]" icon="&#xe66a;" />
                            </TouchableOpacity>
                        )}
                    </View>
                    <TouchableOpacity onPress={handleCancel} style={{ marginLeft: 12 }}>
                        <Text style={{ fontSize: 15, color: colors.colorText }}>{t('colisting_general_btn_cancel')}</Text>
                    </TouchableOpacity>
                </View>

                {loading ? (
                    <SearchSkeleton />
                ) : hasInput ? (
                    <SearchResultList
                        searchText={searchText}
                        searchResults={searchResults}
                        onItemPress={onItemPress}
                        onToggleFavorite={handleToggleFavorite}
                        onViewMore={onViewMore}
                        onActivityPress={onActivityPress}
                    />
                ) : (
                    <HotSearchList
                        data={hotList}
                        onItemPress={onItemPress}
                        onToggleFavorite={handleToggleFavorite}
                    />
                )}
            </View>
        </Modal>
    )
}

export default SearchPanel
