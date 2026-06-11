import { Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import ChooseIcon from '@/assets/icon/trade/ChooseIcon'
import {
    Actionsheet,
    ActionsheetBackdrop,
    ActionsheetContent,
    ActionsheetDragIndicator,
    ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const styles = StyleSheet.create({
    dragIndicator: {
        width: proportionalScale(40),
        marginBottom: proportionalVerticalScale(12),
    },
    sheetTitle: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
        textAlign: 'center',
        marginBottom: proportionalVerticalScale(18),
    },
    sheetOptionRow: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: proportionalVerticalScale(14),
    },
    sheetOptionText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
    },
})

const SNAP_POINTS = {
    type: [42],
    status: [42],
}

export default function CardFilterSheet({ isOpen, sheetType, options, selectedKey, onClose, onSelect }) {
    const { t } = useTranslation()

    const title =
        sheetType === 'type'
            ? t('card_center_filter_type_title')
            : t('card_center_filter_status_title')

    const handleSelect = (key) => {
        onSelect?.(key)
        onClose?.()
    }

    return (
        <Actionsheet
            isOpen={isOpen}
            snapPoints={SNAP_POINTS[sheetType] || [30]}
            onClose={onClose}
        >
            <ActionsheetBackdrop className="bg-[#000000]" />
            <ActionsheetContent className="border-0 bg-[--bg-color]">
                <ActionsheetDragIndicatorWrapper>
                    <ActionsheetDragIndicator
                        className="bg-[--color-text-subtle]"
                        style={styles.dragIndicator}
                    />
                </ActionsheetDragIndicatorWrapper>

                <AppText
                    className="text-[--color-text]"
                    style={styles.sheetTitle}
                    fontFamily="medium"
                >
                    {title}
                </AppText>

                <View className="w-full">
                    {options.map((item) => {
                        const isSelected = item.key === selectedKey

                        return (
                            <Pressable
                                key={item.key}
                                style={styles.sheetOptionRow}
                                onPress={() => handleSelect(item.key)}
                            >
                                <AppText
                                    className="text-[--color-text]"
                                    style={styles.sheetOptionText}
                                    fontFamily="medium"
                                >
                                    {item.label}
                                </AppText>
                                {isSelected ? <ChooseIcon size={proportionalScale(16)} /> : null}
                            </Pressable>
                        )
                    })}
                </View>
            </ActionsheetContent>
        </Actionsheet>
    )
}
