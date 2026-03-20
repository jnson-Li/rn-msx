import React from 'react'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { useDispatch } from 'react-redux'
import type { FavoriteRecommendItem } from '@/store/slices/favorite-slice'
import { toggleRecommendSymbol } from '@/store/slices/favorite-slice'

interface Props {
    title?: string
    items: FavoriteRecommendItem[]
    onSubmit: () => void
    submitText?: string
    submitting?: boolean
}

function CheckCircle({ checked }: { checked: boolean }) {
    return (
        <View
            className={`h-[16px] w-[16px] items-center justify-center rounded-full border ${
                checked ? 'border-white bg-white' : 'border-[#6E6E73] bg-transparent'
            }`}
        >
            {checked ? <Text className="text-[12px] font-bold text-black">✓</Text> : null}
        </View>
    )
}

export default function FavoriteRecommendGrid({
    title = 'Select currency',
    items,
    onSubmit,
    submitText = 'Add to Favorites',
    submitting = false,
}: Props) {
    const dispatch = useDispatch()

    return (
        <View className="flex-1">
            <Text className="mb-4 text-[16px] font-semibold text-white">选择币种</Text>
            <View className="flex-row flex-wrap justify-between">
                {items.map((item) => (
                    <Pressable
                        key={item.symbol}
                        disabled={submitting}
                        onPress={() => dispatch(toggleRecommendSymbol(item.symbol))}
                        className="mb-4 h-[68px] w-[48%] rounded-[20px] bg-[#111216] px-6 py-6"
                    >
                        <View className="flex-row items-center justify-between flex-1">
                            <View className="flex-1">
                                <View className="flex-row flex-wrap items-center">
                                    <Text className="text-[14px] font-medium text-white">
                                        {item.symbol}
                                    </Text>
                                    {item.quoteSymbol ? (
                                        <Text className="ml-2 text-[12px] text-[#A1A1AA]">
                                            {item.quoteSymbol}
                                        </Text>
                                    ) : null}
                                </View>
                            </View>

                            <CheckCircle checked={item.selected} />
                        </View>
                    </Pressable>
                ))}
            </View>

            <Pressable
                disabled={submitting}
                onPress={onSubmit}
                className={`mt-6 items-center justify-center rounded-full h-12 ${
                    submitting ? 'bg-[#8BAE2D]' : 'bg-[#B7F51D]'
                }`}
            >
                {submitting ? (
                    <ActivityIndicator color="#000" />
                ) : (
                    <Text className="text-[14px] font-semibold text-black">{submitText}</Text>
                )}
            </Pressable>
        </View>
    )
}
