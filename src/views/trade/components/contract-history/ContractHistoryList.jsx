import React from 'react'
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native'
import EmptyDataComponent from '@/components/EmptyDataComponent'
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
}) => {
    const listData = Array.isArray(data) ? data : []

    return (
        <FlatList
            data={listData}
            keyExtractor={keyExtractor}
            renderItem={renderItem}
            ItemSeparatorComponent={ItemSeparator}
            contentContainerStyle={
                listData.length === 0 ? styles.emptyContent : styles.contentContainer
            }
            showsVerticalScrollIndicator={false}
            refreshControl={
                <RefreshControl tintColor="#d9d9d9" refreshing={loading} onRefresh={onRefresh} />
            }
            onEndReached={onEndReached}
            onEndReachedThreshold={0.2}
            ListEmptyComponent={<EmptyDataComponent customText={emptyText} showEmpty={true} />}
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
