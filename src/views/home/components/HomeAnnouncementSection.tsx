import React from 'react'
import { Pressable, Text, View } from 'react-native'

export interface AnnouncementItem {
    id: string
    title: string
    time: string
}

interface Props {
    title?: string
    list: AnnouncementItem[]
    onPressItem?: (item: AnnouncementItem) => void
    onPressMore?: () => void
    moreText?: string
}

export default function HomeAnnouncementSection({
    title = 'Announcement',
    list,
    onPressItem,
    onPressMore,
    moreText = 'View more',
}: Props) {
    return (
        <View className="bg-black">
            <Text className="mb-6 text-[16px] font-medium text-white">{title}</Text>

            {list.map((item) => (
                <Pressable key={item.id} onPress={() => onPressItem?.(item)} className="mb-7">
                    <Text className="text-[14px] font-medium text-white">{item.title}</Text>
                    <Text className="mt-3 text-[12px] text-[#8E8E93]">{item.time}</Text>
                </Pressable>
            ))}

            <Pressable
                onPress={onPressMore}
                className="mt-2 items-center justify-center rounded-full bg-[#111216] h-[44px]"
            >
                <Text className="text-[14px] font-medium text-white">{moreText}</Text>
            </Pressable>
        </View>
    )
}
