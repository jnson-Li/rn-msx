import React from 'react'
import { View } from 'react-native'
import SkeletonLoading from 'expo-skeleton-loading'
import { useSelector } from 'react-redux'

const ROW_COUNT = 8

const SearchSkeleton = () => {
    const theme = useSelector((state) => state.user.theme)
    const bg = theme === 'dark' ? '#1a1a1a' : '#f0f0f0'
    const highlight = theme === 'dark' ? '#2a2a2a' : '#e0e0e0'

    return (
        <SkeletonLoading background={bg} highlight={highlight}>
            <View style={{ paddingHorizontal: 16, paddingTop: 20 }}>
                <View
                    style={{
                        width: 80,
                        height: 18,
                        borderRadius: 4,
                        marginBottom: 20,
                        backgroundColor: bg,
                    }}
                />
                {Array.from({ length: ROW_COUNT }).map((_, i) => (
                    <View
                        key={i}
                        style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            height: 60,
                            marginBottom: 4,
                        }}
                    >
                        <View
                            style={{
                                width: 20,
                                height: 16,
                                borderRadius: 4,
                                marginRight: 12,
                                backgroundColor: bg,
                            }}
                        />
                        <View
                            style={{
                                width: 36,
                                height: 36,
                                borderRadius: 18,
                                marginRight: 12,
                                backgroundColor: bg,
                            }}
                        />
                        <View style={{ flex: 1 }}>
                            <View
                                style={{
                                    width: '60%',
                                    height: 14,
                                    borderRadius: 4,
                                    backgroundColor: bg,
                                }}
                            />
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                            <View
                                style={{
                                    width: 60,
                                    height: 14,
                                    borderRadius: 4,
                                    marginBottom: 6,
                                    backgroundColor: bg,
                                }}
                            />
                            <View
                                style={{
                                    width: 40,
                                    height: 12,
                                    borderRadius: 4,
                                    backgroundColor: bg,
                                }}
                            />
                        </View>
                        <View
                            style={{
                                width: 20,
                                height: 20,
                                borderRadius: 4,
                                marginLeft: 12,
                                backgroundColor: bg,
                            }}
                        />
                    </View>
                ))}
            </View>
        </SkeletonLoading>
    )
}

export default SearchSkeleton
