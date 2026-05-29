import React, { type ComponentProps } from 'react'
import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    View,
    type StyleProp,
    type ViewStyle,
} from 'react-native'
import { useDispatch } from 'react-redux'
import FavoriteCheck from '@/assets/icon/favorite/FavoriteCheck'
import FavoriteUnCheck from '@/assets/icon/favorite/FavoriteUnCheck'
import type { FavoriteRecommendItem } from '@/store/slices/favorite-slice'
import type { FavoriteBatchItem } from '@/types/favorite'
import { toggleRecommendSymbol } from '@/store/slices/favorite-slice'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import Blurred3DBadge from '../Blurred3DImage'
import AppText from '@/components/AppText'
import AppButton from '../AppButton'
import { useTranslation } from 'react-i18next'
import { jsTheme } from '@/theme/jstheme'

type AppButtonType = NonNullable<ComponentProps<typeof AppButton>['type']>

interface Props {
    title?: string
    items: FavoriteRecommendItem[]
    onSubmit: (selectedItems: FavoriteBatchItem[]) => void
    submitText?: string
    submitting?: boolean
    containerStyle?: StyleProp<ViewStyle>
    submitButtonType?: AppButtonType
    forceDark?: boolean
}

function CheckCircle({ checked, forceDark = false }: { checked: boolean; forceDark?: boolean }) {
    return checked ? (
        <FavoriteCheck
            size={proportionalScale(18)}
            fill={forceDark ? 'rgba(255, 255, 255, 0.90)' : undefined}
        />
    ) : (
        <FavoriteUnCheck
            size={proportionalScale(18)}
            fill={forceDark ? 'rgba(255, 255, 255, 0.50)' : undefined}
        />
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: proportionalScale(16),
    },
    title: {
        marginTop: proportionalVerticalScale(20),
        marginBottom: proportionalVerticalScale(12),
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(34),
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginHorizontal: proportionalScale(-6),
    },
    gridItem: {
        width: '50%',
        paddingHorizontal: proportionalScale(6),
        marginBottom: proportionalVerticalScale(12),
    },
    card: {
        height: proportionalVerticalScale(76),
        borderRadius: proportionalScale(8),
        paddingHorizontal: proportionalScale(12),
        justifyContent: 'center',
    },
    cardContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    symbolRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: proportionalScale(10),
    },
    symbolText: {
        fontSize: proportionalFontScale(15),
        lineHeight: proportionalFontScale(20),
    },
    submitButton: {
        height: proportionalVerticalScale(44),
        marginTop: proportionalVerticalScale(18),
    },
    submitText: {
        fontSize: proportionalFontScale(15),
        lineHeight: proportionalFontScale(20),
    },
    footerButton: {
        height: proportionalVerticalScale(44),
        marginTop: proportionalVerticalScale(8),
    },
    footerButtonText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
    },
})

export default function FavoriteRecommendGrid({
    title = 'Select currency',
    items,
    onSubmit,
    submitText = 'Add to Favorites',
    submitting = false,
    containerStyle,
    submitButtonType = 'green',
    forceDark = false,
}: Props) {
    const { t } = useTranslation()

    const dispatch = useDispatch()
    const displayItems = items.slice(0, 8)
    const selectedItems = displayItems
        .filter((item) => item.selected)
        .map((item) => ({
            symbol: item.symbol,
            type: item.type,
        }))
    const canSubmit = selectedItems.length > 0

    const handleSubmit = () => {
        if (!canSubmit) return

        onSubmit(selectedItems)
    }

    return (
        <View style={[styles.container, containerStyle]}>
            {title && (
                <AppText
                    style={[styles.title, forceDark ? { color: jsTheme.dark.colorText } : null]}
                    className="font-semibold text-[--color-text]"
                    fontFamily="semibold"
                >
                    {title}
                </AppText>
            )}
            <View style={styles.grid}>
                {displayItems.map((item) => (
                    <View key={item.symbol} style={styles.gridItem}>
                        <Pressable
                            disabled={submitting}
                            onPress={() => dispatch(toggleRecommendSymbol(item.symbol))}
                            style={[
                                styles.card,
                                forceDark ? { backgroundColor: jsTheme.dark.colorBgRh } : null,
                            ]}
                            className={forceDark ? undefined : 'bg-[--background-color-bg-rh]'}
                        >
                            <View style={styles.cardContent}>
                                <View className="flex-1">
                                    <View style={styles.symbolRow}>
                                        <Blurred3DBadge
                                            src={item.icons}
                                            symbol={item.symbol}
                                            product={item.product}
                                            containerSize={proportionalScale(26)}
                                            size={proportionalScale(22)}
                                            forceDark={forceDark}
                                            circular
                                        />
                                        <AppText
                                            style={[
                                                styles.symbolText,
                                                forceDark
                                                    ? { color: jsTheme.dark.colorText }
                                                    : null,
                                            ]}
                                            className="font-medium text-[--color-text]"
                                            fontFamily="medium"
                                        >
                                            {item.symbol}
                                        </AppText>
                                    </View>
                                </View>

                                <CheckCircle checked={item.selected} forceDark={forceDark} />
                            </View>
                        </Pressable>
                    </View>
                ))}
            </View>

            <AppButton
                loading={submitting}
                disabled={!canSubmit}
                className="rounded-full"
                style={styles.footerButton}
                textStyle={styles.footerButtonText}
                onPress={handleSubmit}
                type={submitButtonType}
                themeOverride={forceDark ? 'dark' : undefined}
            >
                {submitText}
            </AppButton>
        </View>
    )
}
