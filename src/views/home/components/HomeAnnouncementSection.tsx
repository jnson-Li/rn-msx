import React from 'react'
import { Pressable, Text, View } from 'react-native'
import AppButton from '@/components/AppButton'
import { useTranslation } from 'react-i18next'

export interface AnnouncementItem {
    id: string | number
    title: string
    time: string
}

interface Props {
    title?: string
    list: AnnouncementItem[]
    onPressItem?: (item: AnnouncementItem) => void
    onPressMore?: () => void
    moreText?: string
    loading?: boolean
}

export default function HomeAnnouncementSection({
    title,
    list,
    onPressItem,
    onPressMore,
    moreText,
    loading = false,
}: Props) {
    const { t } = useTranslation()
    const resolvedTitle = title ?? t('account_asset_announcement')
    const resolvedMoreText = moreText ?? t('commonall_text_btn_view_more')

    return (
        <View>
            <Text className="mb-6 text-[16px] font-medium text-[--color-text]">
                {resolvedTitle}
            </Text>

            {loading
                ? [0, 1, 2].map((item) => (
                      <View key={item} className="mb-7">
                          <View className="h-5 rounded bg-[--color-background-primary100]" />
                          <View className="w-1/3 h-4 mt-3 rounded bg-[--color-background-primary100]" />
                      </View>
                  ))
                : list.map((item) => (
                      <Pressable key={item.id} onPress={() => onPressItem?.(item)} className="mb-7">
                          <Text className="text-[14px] font-medium text-[--color-text]">
                              {item.title}
                          </Text>
                          <Text className="mt-3 text-[12px] text-[--color-text-weak]">
                              {item.time}
                          </Text>
                      </Pressable>
                  ))}

            <AppButton
                className="mt-6 rounded-full"
                textClassName="text-[14px]"
                onPress={onPressMore}
                type="gray"
            >
                {resolvedMoreText}
            </AppButton>
        </View>
    )
}
