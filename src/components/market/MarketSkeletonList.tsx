import React from 'react'
import { View } from 'react-native'
import SkeletonLoading from 'expo-skeleton-loading'

interface Props {
    rows?: number
}

export default function MarketSkeletonList({ rows = 7 }: Props) {
    return (
        <SkeletonLoading background="#1A1A1A" highlight="#2A2A2A">
            <View className="px-1">
                {Array.from({ length: rows }).map((_, idx) => (
                    <View
                        key={idx}
                        style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            marginBottom: 20,
                        }}
                    >
                        <View
                            style={{
                                width: 44,
                                height: 44,
                                borderRadius: 22,
                            }}
                        />
                        <View style={{ marginLeft: 12, flex: 1 }}>
                            <View
                                style={{
                                    width: 90,
                                    height: 18,
                                    borderRadius: 4,
                                    marginBottom: 8,
                                }}
                            />
                            <View
                                style={{
                                    width: 140,
                                    height: 14,
                                    borderRadius: 4,
                                }}
                            />
                        </View>
                        <View
                            style={{
                                width: 90,
                                height: 22,
                                borderRadius: 4,
                                marginRight: 12,
                            }}
                        />
                        <View
                            style={{
                                width: 92,
                                height: 40,
                                borderRadius: 8,
                            }}
                        />
                    </View>
                ))}
            </View>
        </SkeletonLoading>
    )
}
