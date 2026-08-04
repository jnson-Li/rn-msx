import React, { useCallback, useEffect, useMemo, useRef } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import BottomCard from '@/components/BottomCard'
import AppText from '@/components/AppText'
import { RightArrow3 } from '@/assets/icon'
import { jsTheme } from '@/theme/jstheme'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const scaleUp = (n) => proportionalScale(n)
const scaleUpFont = (n) => proportionalFontScale(n)

/** 与 TradeOrders 页 route.params.marketType 一致 */
export const ACCOUNT_HISTORY_MARKET_TYPE = {
    ASSET_BILL: 'asset_bill',
    SPOT: 'spot',
    CONTRACT: 'contract',
    IPO: 'ipo',
}

/**
 * @param {Object} props
 * @param {boolean} props.open
 * @param {() => void} props.onClose
 * @param {(marketType: 'asset_bill'|'spot'|'contract'|'ipo') => void} props.onSelect
 * @param {string} [props.title]
 * @param {AccountHistoryPickerOption[]} [props.options]
 */
export default function AccountHistoryPickerSheet({
    open,
    onClose,
    onSelect,
    title,
    options: optionsProp,
}) {
    const sheetRef = useRef(null)
    /** 与 BottomSheet 实际可见状态同步，避免打开动画中被遮罩关闭时重复 dismiss 导致无法再 present */
    const isSheetVisibleRef = useRef(false)
    const { t } = useTranslation()
    const theme = useSelector((s) => s.user.theme)
    const palette = theme === 'dark' ? jsTheme.dark : jsTheme.light

    const defaultOptions = useMemo(
        () => [
            {
                id: 'asset_bill',
                title: t('account_asset_bill'),
                subtitle: t('account_history_asset_bill_desc'),
                marketType: ACCOUNT_HISTORY_MARKET_TYPE.ASSET_BILL,
            },
            {
                id: 'spot',
                title: `${t('dela_spot')}${t('account_asset_records')}`,
                subtitle: t('account_history_spot_desc'),
                marketType: ACCOUNT_HISTORY_MARKET_TYPE.SPOT,
            },
            {
                id: 'contract',
                title: `${t('tab_bar_text_contract')}${t('account_asset_records')}`,
                subtitle: t('account_history_contract_desc'),
                marketType: ACCOUNT_HISTORY_MARKET_TYPE.CONTRACT,
            },
            {
                id: 'ipo',
                title: t('ipo_record_title'),
                subtitle: t('account_history_ipo_desc'),
                marketType: ACCOUNT_HISTORY_MARKET_TYPE.IPO,
            },
        ],
        [t],
    )

    const options = optionsProp ?? defaultOptions

    useEffect(() => {
        if (open) {
            const frame = requestAnimationFrame(() => {
                sheetRef.current?.open()
            })
            return () => cancelAnimationFrame(frame)
        }
        if (isSheetVisibleRef.current) {
            sheetRef.current?.close()
        }
    }, [open])

    const handleSheetChanges = useCallback(
        (visible) => {
            isSheetVisibleRef.current = visible
            if (!visible) onClose()
        },
        [onClose],
    )

    const handleSheetDismiss = useCallback(() => {
        isSheetVisibleRef.current = false
        onClose()
    }, [onClose])

    const handleSelect = useCallback(
        (marketType) => {
            sheetRef.current?.close()
            onClose()
            onSelect(marketType)
        },
        [onClose, onSelect],
    )

    return (
        <BottomCard
            ref={sheetRef}
            scrollEnabled={false}
            enableDynamicSizing
            handleChanges={handleSheetChanges}
            handleDismiss={handleSheetDismiss}
            name="accountHistoryPicker"
        >
            <AppText
                fontFamily="semibold"
                style={[styles.sheetTitle, { color: palette.colorText }]}
                useFontForAllLanguages
            >
                {title ?? t('account_history_picker_title')}
            </AppText>

            <View style={styles.list}>
                {options.map((item, index) => (
                    <View key={item.id}>
                        <Pressable
                            style={styles.row}
                            onPress={() => handleSelect(item.marketType)}
                            accessibilityRole="button"
                            accessibilityLabel={item.title}
                        >
                            <View style={styles.rowText}>
                                <AppText
                                    fontFamily="medium"
                                    style={[styles.rowTitle, { color: palette.colorText }]}
                                    useFontForAllLanguages
                                >
                                    {item.title}
                                </AppText>
                                <AppText
                                    style={[styles.rowSubtitle, { color: palette.colorTextWeak }]}
                                    useFontForAllLanguages
                                >
                                    {item.subtitle}
                                </AppText>
                            </View>
                            <RightArrow3 size={scaleUp(16)} fill={palette.colorTextDisabled} />
                        </Pressable>
                        {index < options.length - 1 ? (
                            <View
                                style={[
                                    styles.divider,
                                    { backgroundColor: palette.colorBorderHeader },
                                ]}
                            />
                        ) : null}
                    </View>
                ))}
            </View>
        </BottomCard>
    )
}

const styles = StyleSheet.create({
    sheetTitle: {
        fontSize: scaleUpFont(16),
        fontWeight: '500',
        textAlign: 'center',
        paddingVertical: proportionalVerticalScale(4),
    },
    list: {
        width: '100%',
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: proportionalVerticalScale(20),
    },
    rowText: {
        flex: 1,
        minWidth: 0,
        paddingRight: scaleUp(12),
        gap: proportionalVerticalScale(8),
    },
    rowTitle: {
        fontSize: scaleUpFont(16),
        fontWeight: '500',
        lineHeight: 'normal',
    },
    rowSubtitle: {
        fontSize: scaleUpFont(14),
        fontWeight: '400',
        lineHeight: 'normal',
    },
    divider: {
        height: StyleSheet.hairlineWidth,
        width: '100%',
    },
})
