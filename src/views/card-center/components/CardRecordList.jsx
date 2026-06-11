import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import CardRecordListItem from './CardRecordListItem'
import CardRecordListItemSkeleton from './CardRecordListItemSkeleton'
import { getRecordItemKey } from '../hooks/useCardRecordList'

const SKELETON_DATA = [1, 2, 3, 4, 5]
const ITEM_SEPARATOR_HEIGHT = 20

const styles = StyleSheet.create({
    list: {
        flex: 1,
    },
    listContent: {
        flexGrow: 1,
    },
    itemSeparator: {
        height: ITEM_SEPARATOR_HEIGHT,
    },
})

function ItemSeparator() {
    return <View style={styles.itemSeparator} />
}

export default function CardRecordList({
    data,
    loading = false,
    refreshing = false,
    loadingMore = false,
    onRefresh,
    onEndReached,
}) {
    const { t } = useTranslation()
    const insets = useSafeAreaInsets()

    const contentContainerStyle = {
        ...styles.listContent,
        paddingBottom: insets.bottom + 24,
    }

    if (loading) {
        return (
            <FlatList
                style={styles.list}
                data={SKELETON_DATA}
                keyExtractor={(item) => String(item)}
                renderItem={() => <CardRecordListItemSkeleton />}
                ItemSeparatorComponent={ItemSeparator}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={contentContainerStyle}
            />
        )
    }

    if (!data.length) {
        return (
            <View className="flex-1 pt-[122px]">
                <EmptyDataComponent showEmpty customText={t('card_center_record_no_data')} />
            </View>
        )
    }

    return (
        <FlatList
            style={styles.list}
            data={data}
            keyExtractor={(item, index) => `${getRecordItemKey(item)}-${index}`}
            renderItem={({ item }) => <CardRecordListItem item={item} />}
            ItemSeparatorComponent={ItemSeparator}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={contentContainerStyle}
            refreshControl={
                onRefresh ? (
                    <RefreshControl
                        tintColor="#d9d9d9"
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                    />
                ) : undefined
            }
            onEndReached={onEndReached}
            onEndReachedThreshold={0.2}
            ListFooterComponent={
                loadingMore ? (
                    <View className="items-center justify-center py-4">
                        <ActivityIndicator size="small" color="#999" />
                    </View>
                ) : null
            }
        />
    )
}
