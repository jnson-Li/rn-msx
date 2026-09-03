import React from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import { useTranslation } from 'react-i18next'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

export interface AnnouncementItem {
    uniqueId: string | number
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
        fontSize: proportionalFontScale(16),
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
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(22),
    },
    itemTime: {
        marginTop: proportionalVerticalScale(12),
        fontSize: proportionalFontScale(13),
        lineHeight: proportionalFontScale(18),
    },
    moreButton: {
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
            <AppText
                style={styles.title}
                className="font-medium text-[--color-text]"
                fontFamily="medium"
            >
                {resolvedTitle}
            </AppText>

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
                          key={item.uniqueId}
                          onPress={() => onPressItem?.(item)}
                          style={styles.listItem}
                      >
                          <AppText
                              style={styles.itemTitle}
                              className="font-medium text-[--color-text]"
                              fontFamily="medium"
                          >
                              {item.title}
                          </AppText>
                          <AppText
                              style={styles.itemTime}
                              className="text-[--color-text-weak]"
                              fontFamily="regular"
                              useFontForAllLanguages
                          >
                              {item.time}
                          </AppText>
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
