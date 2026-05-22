import React, { forwardRef, useCallback, useImperativeHandle, useRef, useState } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { Keyboard, Pressable, TouchableWithoutFeedback, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useDispatch } from 'react-redux'

import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import BottomCard from '@/components/BottomCard'
import { Checkbox, CheckboxIcon, CheckboxIndicator } from '@/components/ui/checkbox'
import { CheckIcon } from '@/components/ui/icon'
import { setOneClickCloseConfirm } from '@/store/slices/userslices'
import { proportStyles } from '@/styles/proportStyles'

const ONE_CLICK_CLOSE_CONFIRM_STORAGE_KEY = 'oneClickCloseConfirm'

function ContractOneClickCloseConfirmDialog(_, ref) {
    const { t } = useTranslation()
    const dispatch = useDispatch()
    const bottomSheetRef = useRef(null)
    const onConfirmRef = useRef(null)
    const [dontShowAgain, setDontShowAgain] = useState(false)

    const handleBottomChanges = useCallback((visible) => {
        if (!visible) {
            setDontShowAgain(false)
            onConfirmRef.current = null
        }
    }, [])

    const handleConfirm = useCallback(async () => {
        if (dontShowAgain) {
            dispatch(setOneClickCloseConfirm(false))
            try {
                await AsyncStorage.setItem(ONE_CLICK_CLOSE_CONFIRM_STORAGE_KEY, 'false')
            } catch (error) {
                console.error('Persist oneClickCloseConfirm error:', error)
            }
        }
        onConfirmRef.current?.()
        bottomSheetRef.current?.close()
    }, [dispatch, dontShowAgain])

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
                                    {'\u4e0d\u518d\u63d0\u793a'}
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
