import React from 'react'
import { Pressable, Text, View } from 'react-native'
import AppButton from '@/components/AppButton'
import { useTranslation } from 'react-i18next'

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
    const { t } = useTranslation()
    return (
        <View>
            <Text className="mb-6 text-[16px] font-medium text-[--color-text]">{title}</Text>

            {list.map((item) => (
                <Pressable key={item.id} onPress={() => onPressItem?.(item)} className="mb-7">
                    <Text className="text-[14px] font-medium text-[--color-text]">
                        {item.title}
                    </Text>
                    <Text className="mt-3 text-[12px] text-[--color-text-weak]">{item.time}</Text>
                </Pressable>
            ))}

            <AppButton
                className="mt-8 rounded-full"
                textClassName="text-[14px]"
                onPress={onPressMore}
                type="gray"
            >
                {t('commonall_text_btn_view_more')}
            </AppButton>
        </View>
    )
}
