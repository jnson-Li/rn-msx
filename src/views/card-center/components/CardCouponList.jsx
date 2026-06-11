import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import { useTranslation } from 'react-i18next'
import CardCouponItem from './CardCouponItem'
import CardCouponItemSkeleton from './CardCouponItemSkeleton'
import { proportionalScale, proportionalVerticalScale } from '@/utils/size-matters'

const SKELETON_DATA = [1, 2, 3, 4, 5]

const styles = StyleSheet.create({
    listContent: {
        paddingHorizontal: proportionalScale(16),
        paddingTop: proportionalVerticalScale(4),
        flexGrow: 1,
    },
    emptyContainer: {
        flex: 1,
    },
})

export default function CardCouponList({
    data,
    loading = false,
    refreshing = false,
    loadingMore = false,
    onRefresh,
    onEndReached,
    onPressAction,
    onPressInfo,
}) {
    const { t } = useTranslation()
    const insets = useSafeAreaInsets()

    const contentContainerStyle = {
        ...styles.listContent,
        paddingBottom: insets.bottom + proportionalVerticalScale(16),
    }
    if (loading) {
        return (
            <FlatList
                data={SKELETON_DATA}
                keyExtractor={(item) => String(item)}
                renderItem={() => <CardCouponItemSkeleton />}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={contentContainerStyle}
            />
        )
    }

    if (!data.length) {
        return (
            <View style={[styles.emptyContainer, { paddingBottom: insets.bottom }]}>
                <EmptyDataComponent showEmpty customText={t('common_no_card_data')} />
            </View>
        )
    }

    return (
        <FlatList
            data={data}
            keyExtractor={(item) => String(item.rewardId)}
            renderItem={({ item }) => (
                <CardCouponItem
                    item={item}
                    onPressAction={onPressAction}
                    onPressInfo={onPressInfo}
                />
            )}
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
