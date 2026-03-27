import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import AppButton from '@/components/AppButton'
import { useTranslation } from 'react-i18next'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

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

const styles = StyleSheet.create({
    title: {
        marginBottom: proportionalVerticalScale(24),
        fontSize: proportionalFontScale(17),
        lineHeight: proportionalFontScale(24),
    },
    skeletonItem: {
        marginBottom: proportionalVerticalScale(28),
    },
    skeletonTitle: {
        height: proportionalVerticalScale(20),
        borderRadius: proportionalScale(4),
    },
    skeletonTime: {
        width: '33%',
        height: proportionalVerticalScale(16),
        marginTop: proportionalVerticalScale(12),
        borderRadius: proportionalScale(4),
    },
    listItem: {
        marginBottom: proportionalVerticalScale(28),
    },
    itemTitle: {
        fontSize: proportionalFontScale(15),
        lineHeight: proportionalFontScale(22),
    },
    itemTime: {
        marginTop: proportionalVerticalScale(12),
        fontSize: proportionalFontScale(13),
        lineHeight: proportionalFontScale(18),
    },
    moreButton: {
        marginTop: proportionalVerticalScale(24),
        height: proportionalVerticalScale(44),
    },
    moreButtonText: {
        fontSize: proportionalFontScale(15),
        lineHeight: proportionalFontScale(20),
    },
})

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
            <Text style={styles.title} className="font-medium text-[--color-text]">
                {resolvedTitle}
            </Text>

            {loading
                ? [0, 1, 2].map((item) => (
                      <View key={item} style={styles.skeletonItem}>
                          <View
                              style={styles.skeletonTitle}
                              className="bg-[--color-background-primary100]"
                          />
                          <View
                              style={styles.skeletonTime}
                              className="bg-[--color-background-primary100]"
                          />
                      </View>
                  ))
                : list.map((item) => (
                      <Pressable
                          key={item.id}
                          onPress={() => onPressItem?.(item)}
                          style={styles.listItem}
                      >
                          <Text
                              style={styles.itemTitle}
                              className="font-medium text-[--color-text]"
                          >
                              {item.title}
                          </Text>
                          <Text style={styles.itemTime} className="text-[--color-text-weak]">
                              {item.time}
                          </Text>
                      </Pressable>
                  ))}

            <AppButton
                className="rounded-full"
                style={styles.moreButton}
                textStyle={styles.moreButtonText}
                onPress={onPressMore}
                type="gray"
            >
                {resolvedMoreText}
            </AppButton>
        </View>
    )
}
