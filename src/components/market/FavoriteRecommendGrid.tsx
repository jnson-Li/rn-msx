import React from 'react'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { useDispatch } from 'react-redux'
import FavoriteCheck from '@/assets/icon/favorite/FavoriteCheck'
import FavoriteUnCheck from '@/assets/icon/favorite/FavoriteUnCheck'
import type { FavoriteRecommendItem } from '@/store/slices/favorite-slice'
import type { FavoriteBatchItem } from '@/types/favorite'
import { toggleRecommendSymbol } from '@/store/slices/favorite-slice'
import Blurred3DBadge from '../Blurred3DImage'

interface Props {
    title?: string
    items: FavoriteRecommendItem[]
    onSubmit: (selectedItems: FavoriteBatchItem[]) => void
    submitText?: string
    submitting?: boolean
}

function CheckCircle({ checked }: { checked: boolean }) {
    return checked ? <FavoriteCheck size={16} /> : <FavoriteUnCheck size={16} />
}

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
                <Text className="mb-4 mt-6 text-[16px] font-semibold text-[--color-text]">
                    {title}
                </Text>
            )}
            <View className="flex-row flex-wrap justify-between mt-4">
                {displayItems.map((item) => (
                    <Pressable
                        key={item.symbol}
                        disabled={submitting}
                        onPress={() => dispatch(toggleRecommendSymbol(item.symbol))}
                        className="mb-4 h-[68px] w-[48%] rounded-[20px] bg-[--background-color-bg-rh] px-3 py-6"
                    >
                        <View className="flex-row items-center justify-between flex-1">
                            <View className="flex-1">
                                <View className="flex-row flex-wrap items-center gap-2">
                                    <Blurred3DBadge
                                        src={item.icon}
                                        symbol={item.symbol}
                                        product={item.product}
                                        containerSize={24}
                                        size={20}
                                    />
                                    <Text className="text-[14px] font-medium text-[--color-text]">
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
                className={`mt-4 items-center justify-center rounded-full h-12 ${
                    submitting ? 'bg-[#8BAE2D]' : 'bg-[#BCFF2F]'
                }`}
            >
                {submitting ? (
                    <ActivityIndicator color="#000" />
                ) : (
                    <Text className="text-[14px] font-medium text-black">{submitText}</Text>
                )}
            </Pressable>
        </View>
    )
}
