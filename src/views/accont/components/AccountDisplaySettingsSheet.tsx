import React, { useMemo } from 'react'
import { Platform, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import AppText from '@/components/AppText'
import {
    Actionsheet,
    ActionsheetBackdrop,
    ActionsheetContent,
    ActionsheetDragIndicator,
    ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet'
import { Switch } from '@/components/ui/switch'
import { jsTheme } from '@/theme/jstheme'
import { proportionalFontScale, proportionalScale, proportionalVerticalScale } from '@/utils/size-matters'

const scaleUp = (n: number) => proportionalScale(n)
const scaleUpFont = (n: number) => proportionalFontScale(n)

/** 小额 USDT 开区间上界（不含 1）：估值在 (0, 1) USDT 内视为小额 */
export const ACCOUNT_SMALL_ASSET_USDT_UPPER_OPEN = 1

export type SpotLikeForSmallFilter = {
    symbol?: string
    balance?: string | number
    useBalance?: string | number
    amtTotal?: string | number
}

export function spotRowUsdValueForSmallFilter(item: SpotLikeForSmallFilter): number {
    const isUsdt = String(item.symbol || '').toUpperCase() === 'USDT'
    if (isUsdt) {
        const n = Number(item.balance ?? item.useBalance ?? 0)
        return Number.isFinite(n) ? n : 0
    }
    const n = Number(item.amtTotal ?? 0)
    return Number.isFinite(n) ? n : 0
}

export function isSmallUsdtDustValue(usdValue: number): boolean {
    return (
        Number.isFinite(usdValue) &&
        usdValue > 0 &&
        usdValue < ACCOUNT_SMALL_ASSET_USDT_UPPER_OPEN
    )
}

export function filterSpotItemsBySmallAssetSetting<T extends SpotLikeForSmallFilter>(
    items: T[],
    showSmallAssets: boolean,
): T[] {
    if (showSmallAssets) return items
    return items.filter((it) => !isSmallUsdtDustValue(spotRowUsdValueForSmallFilter(it)))
}

/** 资金账户仅 USDT 一行：关闭「显示小额资产」且余额在 (0,1) USDT 时不展示该行 */
export function isFundingUsdtRowHiddenBySmallFilter(
    showSmallAssets: boolean,
    hasValidFundBal: boolean,
    balanceRaw: unknown,
): boolean {
    if (!hasValidFundBal || showSmallAssets) return false
    return isSmallUsdtDustValue(Number(balanceRaw))
}

type AccountDisplaySettingsSheetProps = {
    open: boolean
    onClose: () => void
    showSmallAssets: boolean
    onShowSmallAssetsChange: (value: boolean) => void
}

/** 固定屏高比例，减轻 Actionsheet 内容高度从 0 变化时的跳动 */
const SHEET_SNAP_POINTS_PCT = 22

/** 设计稿轨道 px（用于等比缩放到系统 Switch 固有尺寸） */
const SWITCH_TRACK_W_PX = 36
const SWITCH_TRACK_H_PX = 20

/** RN Switch 近似固有尺寸（pt），与 scale 目标对齐 */
const SWITCH_INTRINSIC = Platform.select({
    ios: { width: 51, height: 31 },
    android: { width: 52, height: 32 },
    default: { width: 51, height: 31 },
})

/**
 * 本文件内联 Gluestack Actionsheet（不经过 `AppActionSheet`），样式与交互自控。
 */
export default function AccountDisplaySettingsSheet({
    open,
    onClose,
    showSmallAssets,
    onShowSmallAssetsChange,
}: AccountDisplaySettingsSheetProps) {
    const { t } = useTranslation()
    const theme = useSelector((s: { user: { theme?: string } }) => s.user.theme)
    const isDark = theme === 'dark'
    const palette = isDark ? jsTheme.dark : jsTheme.light

    const switchTrackOff = isDark ? palette.colorBackgroundPrimary100 : palette.colorBackgroundPrimary300
    const switchTrackOn = palette.colorTextGreen
    const switchTrackColors = useMemo(
        () => ({ false: switchTrackOff, true: switchTrackOn }),
        [switchTrackOff, switchTrackOn],
    )

    const switchTargetW = scaleUp(SWITCH_TRACK_W_PX)
    const switchTargetH = scaleUp(SWITCH_TRACK_H_PX)
    const switchScaleX = switchTargetW / SWITCH_INTRINSIC.width
    const switchScaleY = switchTargetH / SWITCH_INTRINSIC.height

    /** 与主题一致：浅色白拇指、深色黑拇指（`jsTheme` 中 `colorIconWhite` 在 dark 为 #000） */
    const switchThumbColor = palette.colorIconWhite

    return (
        <Actionsheet isOpen={open} onClose={onClose} snapPoints={[SHEET_SNAP_POINTS_PCT]}>
            <ActionsheetBackdrop
                style={{
                    backgroundColor: 'rgba(0, 0, 0, 0.6)',
                }}
            />
            <ActionsheetContent
                style={{
                    borderTopLeftRadius: scaleUp(20),
                    borderTopRightRadius: scaleUp(20),
                    paddingHorizontal: scaleUp(20),
                    paddingBottom: scaleUp(20),
                    paddingTop: 0,
                }}
                className="border-0 bg-[--color-background-window]"
            >
                <ActionsheetDragIndicatorWrapper
                    className="flex items-center justify-center"
                    style={{ height: scaleUp(35) }}
                >
                    <ActionsheetDragIndicator className="bg-[--color-text-disabled]" style={styles.dragIndicator} />
                </ActionsheetDragIndicatorWrapper>

                <AppText
                    fontFamily="semibold"
                    className="text-[--color-text] font-[600]"
                    style={[styles.sheetTitle, { color: palette.colorText }]}
                    useFontForAllLanguages
                >
                    {t('account_wallet_display_settings_title')}
                </AppText>

                <View style={styles.childrenWrap}>
                    <View className="flex-row items-center" style={[styles.row, styles.rowFullWidth]}>
                        <View className="min-w-0 flex-1 flex-col" style={styles.rowTextWrap}>
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text]"
                                style={[styles.rowTitle, { color: palette.colorText }]}
                                useFontForAllLanguages
                            >
                                {t('account_wallet_show_small_assets')}
                            </AppText>
                            <AppText
                                className="text-[--color-text-weak]"
                                style={[styles.rowHint, { color: palette.colorTextWeak }]}
                                useFontForAllLanguages
                            >
                                {t('account_wallet_show_small_assets_hint')}
                            </AppText>
                        </View>
                        <View
                            style={{
                                width: switchTargetW,
                                height: switchTargetH,
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                        >
                            <Switch
                                value={showSmallAssets}
                                onValueChange={onShowSmallAssetsChange}
                                accessibilityRole="switch"
                                accessibilityLabel={t('account_wallet_show_small_assets')}
                                accessibilityState={{ checked: showSmallAssets }}
                                trackColor={switchTrackColors}
                                thumbColor={switchThumbColor}
                                ios_backgroundColor={switchTrackOff}
                                style={{
                                    transform: [{ scaleX: switchScaleX }, { scaleY: switchScaleY }],
                                }}
                            />
                        </View>
                    </View>
                </View>
            </ActionsheetContent>
        </Actionsheet>
    )
}

const styles = StyleSheet.create({
    dragIndicator: {
        width: scaleUp(30),
        height: scaleUp(3),
        borderRadius: scaleUp(30),
    },
    sheetTitle: {
        fontSize: scaleUpFont(18),
        lineHeight: scaleUpFont(22),
        textAlign: 'center',
        marginBottom: scaleUp(16),
    },
    childrenWrap: {
        width: '100%',
    },
    rowFullWidth: {
        width: '100%',
        alignSelf: 'stretch',
    },
    row: {
        paddingTop: proportionalVerticalScale(4),
        paddingBottom: proportionalVerticalScale(8),
    },
    rowTextWrap: {
        paddingRight: proportionalScale(12),
        gap: proportionalVerticalScale(6),
    },
    rowTitle: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
        marginBottom: proportionalVerticalScale(4),
    },
    rowHint: {
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalFontScale(18),
    },
})
