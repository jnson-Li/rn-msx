import React from 'react'
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import { proportStyles } from '@/styles/proportStyles'
import { proportionalVerticalScale } from '@/utils/size-matters'
import IpoRecordListSkeleton from './IpoRecordListSkeleton'

export default function IpoRecordList({
    data = [],
    loading = false,
    loadingMore = false,
    onRefresh,
    onEndReached,
    renderItem,
    emptyText,
    keyExtractor,
}) {
    const listData = Array.isArray(data) ? data : []

    return (
        <FlatList
            style={styles.list}
            data={listData}
            keyExtractor={keyExtractor}
            renderItem={renderItem}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={
                listData.length === 0
                    ? loading
                        ? styles.loadingContent
                        : styles.emptyContent
                    : styles.contentContainer
            }
            refreshControl={
                <RefreshControl tintColor="#d9d9d9" refreshing={loading} onRefresh={onRefresh} />
            }
            onEndReached={onEndReached}
            onEndReachedThreshold={0.2}
            ListEmptyComponent={
                loading ? (
                    <IpoRecordListSkeleton />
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
    list: {
        flex: 1,
        paddingTop: proportionalVerticalScale(24),

    },
    contentContainer: {
        ...proportStyles.ph20,
        ...proportStyles.pb16,
        flexGrow: 1,
    },
    loadingContent: {
        flexGrow: 1,
        paddingBottom: proportionalVerticalScale(16),
    },
    emptyContent: {
        flexGrow: 1,
        justifyContent: 'center',
        ...proportStyles.ph20,
        paddingBottom: proportionalVerticalScale(16),
        minHeight: proportionalVerticalScale(260),
    },
    footer: {
        paddingVertical: proportionalVerticalScale(16),
    },
})
