import React from 'react'
import { StyleSheet, View } from 'react-native'
import SkeletonLoading from 'expo-skeleton-loading'
import { useSelector } from 'react-redux'
import { proportStyles } from '@/styles/proportStyles'
import { jsTheme } from '@/theme/jstheme'
import { proportionalScale, proportionalFontScale } from '@/utils/size-matters'

const ROW_COUNT = 5

const NAME_WIDTHS = [64, 56, 72, 48, 80]
const AMOUNT_WIDTHS = [40, 48, 52, 44, 56]
const STATUS_WIDTHS = [48, 64, 56, 48, 72]

function SkeletonBar({
    width,
    height,
    className = 'rounded bg-[--color-background-primary100]',
    style,
}) {
    return <View className={className} style={[{ width, height }, style]} />
}

export function IpoRecordListItemSkeleton({ index = 0 }) {
    const theme = useSelector((state) => state.user.theme)
    const background = theme === 'light' ? '#d9d9d9' : '#555555'
    const highlight = theme === 'light' ? '#ffffff' : '#666666'
    const borderColor = jsTheme[theme].colorBorderLine

    const nameWidth = proportionalScale(NAME_WIDTHS[index % NAME_WIDTHS.length])
    const amountWidth = proportionalScale(AMOUNT_WIDTHS[index % AMOUNT_WIDTHS.length])
    const statusWidth = proportionalScale(STATUS_WIDTHS[index % STATUS_WIDTHS.length])
    const titleHeight = proportionalFontScale(14)
    const metaHeight = proportionalFontScale(12)
    const dateWidth = proportionalScale(152)
    const iconSize = proportionalScale(28)

    return (
        <View
            className="bg-[--color-background] flex flex-col"
            style={[proportStyles.mb20, proportStyles.gap8]}
        >
            <SkeletonLoading background={background} highlight={highlight}>
                <View className="flex-row items-center" style={proportStyles.gap10}>
                    <SkeletonBar
                        width={iconSize}
                        height={iconSize}
                        className="rounded-full bg-[--color-background-primary100]"
                    />
                    <View className="flex-1 min-w-0 flex-col" style={proportStyles.gap8}>
                        <View className="flex-row items-center justify-between">
                            <View style={styles.nameWrap}>
                                <SkeletonBar width={nameWidth} height={titleHeight} />
                            </View>
                            <SkeletonBar width={amountWidth} height={titleHeight} />
                        </View>
                        <View className="flex-row items-center justify-between">
                            <SkeletonBar width={dateWidth} height={metaHeight} />
                            <SkeletonBar width={statusWidth} height={metaHeight} />
                        </View>
                    </View>
                </View>
            </SkeletonLoading>
            <View
                style={{
                    ...proportStyles.h1,
                    backgroundColor: borderColor,
                    ...proportStyles.mt12,
                }}
            />
        </View>
    )
}

export default function IpoRecordListSkeleton() {
    return (
        <View style={[proportStyles.ph20, proportStyles.pb16]}>
            {Array.from({ length: ROW_COUNT }).map((_, index) => (
                <IpoRecordListItemSkeleton key={index} index={index} />
            ))}
        </View>
    )
}

const styles = StyleSheet.create({
    nameWrap: {
        flex: 1,
        marginRight: proportionalScale(8),
    },
})
