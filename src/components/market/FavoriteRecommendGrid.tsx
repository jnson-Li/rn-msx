import React from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { useDispatch } from 'react-redux'
import FavoriteCheck from '@/assets/icon/favorite/FavoriteCheck'
import FavoriteUnCheck from '@/assets/icon/favorite/FavoriteUnCheck'
import type { FavoriteRecommendItem } from '@/store/slices/favorite-slice'
import type { FavoriteBatchItem } from '@/types/favorite'
import { toggleRecommendSymbol } from '@/store/slices/favorite-slice'
import { moderateScale, scale, verticalScale } from '@/utils/size-matters'
import Blurred3DBadge from '../Blurred3DImage'

interface Props {
    title?: string
    items: FavoriteRecommendItem[]
    onSubmit: (selectedItems: FavoriteBatchItem[]) => void
    submitText?: string
    submitting?: boolean
}

function CheckCircle({ checked }: { checked: boolean }) {
    return checked ? <FavoriteCheck size={scale(16)} /> : <FavoriteUnCheck size={scale(16)} />
}

const styles = StyleSheet.create({
    title: {
        marginTop: verticalScale(24),
        marginBottom: verticalScale(16),
        fontSize: Math.max(16, moderateScale(16, 0.2)),
        lineHeight: Math.max(22, moderateScale(22, 0.15)),
    },
    grid: {
        marginTop: verticalScale(16),
    },
    card: {
        width: '48%',
        height: verticalScale(68),
        marginBottom: verticalScale(16),
        borderRadius: scale(20),
        paddingHorizontal: scale(12),
        paddingVertical: verticalScale(24),
    },
    cardContent: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    symbolRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: scale(8),
    },
    symbolText: {
        fontSize: Math.max(14, moderateScale(14, 0.2)),
        lineHeight: Math.max(18, moderateScale(18, 0.15)),
    },
    submitButton: {
        height: verticalScale(48),
        marginTop: verticalScale(16),
    },
    submitText: {
        fontSize: Math.max(14, moderateScale(14, 0.2)),
        lineHeight: Math.max(18, moderateScale(18, 0.15)),
    },
})

export default function FavoriteRecommendGrid({
    title = 'Select currency',
    items,
    onSubmit,
    submitText = 'Add to Favorites',
    submitting = false,
}: Props) {
    const dispatch = useDispatch()
    const displayItems = items.slice(0, 8)
    const handleSubmit = () => {
        const selectedItems = displayItems
            .filter((item) => item.selected)
            .map((item) => ({
                symbol: item.symbol,
                type: item.type,
            }))

        onSubmit(selectedItems)
    }

    return (
        <View className="flex-1">
            {title && (
                <Text style={styles.title} className="font-semibold text-[--color-text]">
                    {title}
                </Text>
            )}
            <View style={styles.grid} className="flex-row flex-wrap justify-between">
                {displayItems.map((item) => (
                    <Pressable
                        key={item.symbol}
                        disabled={submitting}
                        onPress={() => dispatch(toggleRecommendSymbol(item.symbol))}
                        style={styles.card}
                        className="bg-[--background-color-bg-rh]"
                    >
                        <View style={styles.cardContent}>
                            <View className="flex-1">
                                <View style={styles.symbolRow}>
                                    <Blurred3DBadge
                                        src={item.icon}
                                        symbol={item.symbol}
                                        product={item.product}
                                        containerSize={scale(24)}
                                        size={scale(20)}
                                    />
                                    <Text
                                        style={styles.symbolText}
                                        className="font-medium text-[--color-text]"
                                    >
                                        {item.symbol}
                                    </Text>
                                </View>
                            </View>

                            <CheckCircle checked={item.selected} />
                        </View>
                    </Pressable>
                ))}
            </View>

            <Pressable
                disabled={submitting}
                onPress={handleSubmit}
                style={styles.submitButton}
                className={`items-center justify-center rounded-full ${
                    submitting ? 'bg-[#8BAE2D]' : 'bg-[#BCFF2F]'
                }`}
            >
                {submitting ? (
                    <ActivityIndicator color="#000" />
                ) : (
                    <Text style={styles.submitText} className="font-medium text-black">
                        {submitText}
                    </Text>
                )}
            </Pressable>
        </View>
    )
}
