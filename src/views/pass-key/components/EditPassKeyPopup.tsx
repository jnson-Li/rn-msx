import React, { forwardRef, useCallback } from 'react'
import { Pressable, View, StyleSheet } from 'react-native'
import { BottomSheetModal, BottomSheetBackdrop, BottomSheetView } from '@gorhom/bottom-sheet'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import AppButton from '@/components/AppButton'
import { EditIcon, DeleteIcon } from '@/assets/icon'
import { jsTheme } from '@/theme/jstheme'
import { scale } from '@/utils/size-matters'

type EditPassKeyPopupProps = {
    onRename?: () => void
    onRemove?: () => void
}

const EditPassKeyPopup = forwardRef<any, EditPassKeyPopupProps>(({ onRename, onRemove }, ref) => {
    const { t } = useTranslation()
    const insets = useSafeAreaInsets()
    const theme = useSelector((state: { user: { theme: 'light' | 'dark' } }) => state.user.theme)
    const themeColors = jsTheme[theme]
    const iconColor = theme === 'dark' ? '#FFFFFF' : '#000000'

    const renderBackdrop = useCallback(
        (backdropProps: any) => (
            <BottomSheetBackdrop
                {...backdropProps}
                style={{ backgroundColor: 'rgba(0, 0, 0, 0.6)' }}
                disappearsOnIndex={-1}
                appearsOnIndex={0}
                pressBehavior="close"
                opacity={theme === 'dark' ? 1 : 0.3}
            />
        ),
        [theme],
    )

    const dismiss = useCallback(() => {
        ;(ref as React.RefObject<any>)?.current?.dismiss()
    }, [ref])

    const handleRename = useCallback(() => {
        dismiss()
        onRename?.()
    }, [dismiss, onRename])

    const handleRemove = useCallback(() => {
        dismiss()
        onRemove?.()
    }, [dismiss, onRemove])

    return (
        <BottomSheetModal
            ref={ref}
            enablePanDownToClose
            enableContentPanningGesture
            enableDynamicSizing
            handleIndicatorStyle={{
                backgroundColor:
                    theme === 'dark'
                        ? jsTheme.dark.colorTextDisabled
                        : jsTheme.light.colorTextDisabled,
            }}
            backgroundStyle={{
                backgroundColor: themeColors.colorBackgroundWindow,
                borderRadius: scale(25),
            }}
            backdropComponent={renderBackdrop}
        >
            <BottomSheetView style={[styles.content, { paddingBottom: insets.bottom }]}>
                <View style={styles.actionRow} className="flex-row">
                    <View className="flex-1 items-center">
                        <Pressable className="items-center" onPress={handleRename} hitSlop={8}>
                            <View
                                style={styles.iconCircle}
                                className="items-center justify-center bg-[--color-background-primary300]"
                            >
                                <EditIcon fill={iconColor} />
                            </View>
                            <AppText
                                className="text-[--color-text]"
                                style={styles.actionLabel}
                                fontFamily="medium"
                            >
                                {t('passkey_edit_popup_rename')}
                            </AppText>
                        </Pressable>
                    </View>
                    <View className="flex-1 items-center">
                        <Pressable className="items-center" onPress={handleRemove} hitSlop={8}>
                            <View
                                style={styles.iconCircle}
                                className="items-center justify-center bg-[--color-background-primary300]"
                            >
                                <DeleteIcon stroke={iconColor} />
                            </View>
                            <AppText
                                className="text-[--color-text]"
                                style={styles.actionLabel}
                                fontFamily="medium"
                            >
                                {t('passkey_edit_popup_remove')}
                            </AppText>
                        </Pressable>
                    </View>
                </View>

                <View style={styles.closeContent}>
                    <AppButton
                        type="gray"
                        className="rounded-full"
                        style={styles.closeButton}
                        textStyle={styles.closeButtonText}
                        textClassName="font-medium"
                        onPress={dismiss}
                    >
                        {t('passkey_edit_popup_close')}
                    </AppButton>
                </View>
            </BottomSheetView>
        </BottomSheetModal>
    )
})

const styles = StyleSheet.create({
    content: {
        paddingTop: scale(10),
    },
    actionRow: {
        marginBottom: scale(20),
    },
    iconCircle: {
        width: scale(50),
        height: scale(50),
        borderRadius: scale(25),
        marginBottom: scale(16),
    },
    actionLabel: {
        fontSize: scale(12),
    },
    closeButton: {
        height: scale(44),
    },
    closeButtonText: {
        fontSize: scale(16),
    },
    closeContent: {
        paddingHorizontal: scale(20),
        paddingVertical: scale(12),
    },
})

export default EditPassKeyPopup
