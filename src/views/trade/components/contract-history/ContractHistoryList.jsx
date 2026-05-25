import React from 'react'
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import TradeOrdersListSkeleton from '@/views/trade/components/TradeOrdersListSkeleton'
import { proportionalScale, proportionalVerticalScale } from '@/utils/size-matters'

const ItemSeparator = () => <View className="h-[1px] bg-[--color-border-line]" />

const ContractHistoryList = ({
    data = [],
    loading = false,
    loadingMore = false,
    onRefresh,
    onEndReached,
    renderItem,
    emptyText,
    keyExtractor,
    listHeaderComponent,
    contentContainerStyle: contentContainerStyleProp,
    ItemSeparatorComponent: ItemSeparatorComponentProp,
}) => {
    const listData = Array.isArray(data) ? data : []

    return (
        <FlatList
            data={listData}
            keyExtractor={keyExtractor}
            renderItem={renderItem}
            ItemSeparatorComponent={ItemSeparatorComponentProp !== undefined ? ItemSeparatorComponentProp : ItemSeparator}
            contentContainerStyle={
                contentContainerStyleProp ??
                (listData.length === 0
                    ? loading
                        ? styles.loadingContent
                        : styles.emptyContent
                    : styles.contentContainer)
            }
            ListHeaderComponent={listHeaderComponent}
            showsVerticalScrollIndicator={false}
            refreshControl={
                <RefreshControl tintColor="#d9d9d9" refreshing={loading} onRefresh={onRefresh} />
            }
            onEndReached={onEndReached}
            onEndReachedThreshold={0.2}
            ListEmptyComponent={
                loading ? (
                    <TradeOrdersListSkeleton includeHorizontalPadding={!contentContainerStyleProp} />
                ) : (
                    <EmptyDataComponent customText={emptyText} showEmpty={true} />
                )
            }
            ListFooterComponent={
                loadingMore ? (
                    <View style={styles.footer}>
                        <ActivityIndicator color="#999" size="small" />
                    </View>
                ) : null
            }
        />
    )
}

const styles = StyleSheet.create({
    contentContainer: {
        paddingHorizontal: proportionalScale(16),
        paddingTop: proportionalVerticalScale(8),
        paddingBottom: proportionalVerticalScale(16),
    },
    loadingContent: {
        flexGrow: 1,
        paddingBottom: proportionalVerticalScale(16),
    },
    emptyContent: {
        flexGrow: 1,
        justifyContent: 'center',
        paddingHorizontal: proportionalScale(16),
        paddingBottom: proportionalVerticalScale(16),
        minHeight: proportionalVerticalScale(260),
    },
    footer: {
        paddingVertical: proportionalVerticalScale(16),
    },
})

export default ContractHistoryList
