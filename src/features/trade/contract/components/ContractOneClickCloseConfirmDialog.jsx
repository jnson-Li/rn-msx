import React, { forwardRef, useCallback, useImperativeHandle, useRef, useState } from 'react'
import { Keyboard, Pressable, TouchableWithoutFeedback, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import BottomCard from '@/components/BottomCard'
import { Checkbox, CheckboxIcon, CheckboxIndicator } from '@/components/ui/checkbox'
import { CheckIcon } from '@/components/ui/icon'
import { proportStyles } from '@/styles/proportStyles'

function ContractOneClickCloseConfirmDialog({ onDisableConfirm }, ref) {
    const { t } = useTranslation()
    const bottomSheetRef = useRef(null)
    const onConfirmRef = useRef(null)
    const [dontShowAgain, setDontShowAgain] = useState(false)

    const handleBottomChanges = useCallback((visible) => {
        if (!visible) {
            setDontShowAgain(false)
            onConfirmRef.current = null
        }
    }, [])

    const handleConfirm = useCallback(() => {
        if (dontShowAgain) {
            void onDisableConfirm?.()
        }
        onConfirmRef.current?.()
        bottomSheetRef.current?.close()
    }, [dontShowAgain, onDisableConfirm])

    useImperativeHandle(ref, () => ({
        open: (onConfirm) => {
            onConfirmRef.current = onConfirm || null
            bottomSheetRef.current?.open()
        },
        close: () => bottomSheetRef.current?.close(),
    }))

    return (
        <BottomCard ref={bottomSheetRef} handleChanges={handleBottomChanges}>
            <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
                <View>
                    <View style={proportStyles.pb20}>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] text-center font-[500]"
                            style={proportStyles.fs18}
                        >
                            {t('stonks_oneClick_close')}
                        </AppText>
                    </View>

                    <View style={proportStyles.pb20}>
                        <AppText
                            fontFamily="regular"
                            className="text-[--color-text] text-center"
                            style={proportStyles.fs16}
                        >
                            {t('account_asset_one_click_close_confirm_message')}
                        </AppText>

                        <View
                            className="flex-row items-center"
                            style={[proportStyles.gap8, proportStyles.mt20]}
                        >
                            <Checkbox
                                value="one-click-close-confirm-disable"
                                size="sm"
                                isChecked={dontShowAgain}
                                onChange={setDontShowAgain}
                            >
                                <CheckboxIndicator
                                    className={
                                        dontShowAgain
                                            ? 'border-0 bg-[--color-text]'
                                            : 'border border-[--color-icon-subtle] bg-[--bg-color]'
                                    }
                                >
                                    <CheckboxIcon as={CheckIcon} className="text-[--bg-color]" />
                                </CheckboxIndicator>
                            </Checkbox>
                            <Pressable
                                onPress={() => setDontShowAgain((prev) => !prev)}
                                hitSlop={8}
                            >
                                <AppText
                                    fontFamily="regular"
                                    className="text-[--color-text]"
                                    style={proportStyles.fs14}
                                >
                                    {t('account_asset_one_click_close_confirm_dont_show_again')}
                                </AppText>
                            </Pressable>
                        </View>
                    </View>

                    <AppButton
                        type="contrast"
                        className="rounded-full"
                        style={proportStyles.h44}
                        onPress={handleConfirm}
                    >
                        {t('ok_component_okline_common_confirm')}
                    </AppButton>
                </View>
            </TouchableWithoutFeedback>
        </BottomCard>
    )
}

export default forwardRef(ContractOneClickCloseConfirmDialog)
