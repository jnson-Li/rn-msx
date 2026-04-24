import React, { useCallback, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { View, TouchableOpacity, Pressable } from 'react-native'
import AppText from '@/components/AppText'
import BottomCard from '@/components/BottomCard'
import Button from '@/components/Button'
import { jsTheme } from '@/theme/jstheme'
import { useSelector } from 'react-redux'
import { scale, verticalScale, ps } from '@/utils/size-matters'

const CardBindingPop = ({ open, onClose, onConfirm, content, presentKey = 0 }) => {
    const { t } = useTranslation()
    const cardRef = useRef(null)
    const theme = useSelector((state) => state.user.theme)

    useEffect(() => {
        if (open) {
            cardRef.current?.open()
        } else {
            cardRef.current?.close()
        }
    }, [open, presentKey])

    const handleSheetChanges = useCallback(
        (visible) => {
            if (!visible) onClose?.()
        },
        [onClose],
    )

    const handleClose = () => {
        cardRef.current?.close()
    }

    const handleConfirm = () => {
        onConfirm?.()
        cardRef.current?.close()
    }

    return (
        <BottomCard ref={cardRef} handleChanges={handleSheetChanges}>
            <View className="flex-col gap-8" style={{ paddingTop: verticalScale(8) }}>
                <AppText
                    fontFamily="medium"
                    className="mt-2 text-center text-[16px] font-[500] text-[--color-text]"
                >
                    {content || t('xcard_bind_card_before_recharge')}
                </AppText>
                <View className="flex-row items-center gap-4">
                    <View className="flex-1">
                        {/* <Button
                            title={t('colisting_general_btn_cancel')}
                            type="black"
                            isOutline
                            borderRadius={scale(10)}
                            onPress={handleClose}
                        /> */}
                        <Pressable
                            onPress={handleClose}
                            className="h-[44px] w-full items-center border border-[--color-text] justify-center"
                            style={{
                                borderRadius: scale(10),
                                height: verticalScale(40),
                            }}
                        >
                            <AppText
                                fontFamily="medium"
                                className="text-[14px] font-[500]"
                                style={{
                                    color: jsTheme[theme].colorText,
                                }}
                            >
                                {t('colisting_general_btn_cancel')}
                            </AppText>
                        </Pressable>
                    </View>
                    <View className="flex-1">
                        <Pressable
                            onPress={handleConfirm}
                            className="h-[44px] w-full items-center justify-center"
                            style={{
                                backgroundColor: jsTheme[theme].btnBgColor,
                                borderRadius: scale(10),
                                height: verticalScale(40),
                            }}
                        >
                            <AppText
                                fontFamily="medium"
                                className="text-[14px] font-[500]"
                                style={{
                                    color: jsTheme[theme].bgColor,
                                    // lineHeight: verticalScale(40),
                                }}
                            >
                                {t('xcard_bind_card')}
                            </AppText>
                        </Pressable>
                    </View>
                </View>
            </View>
        </BottomCard>
    )
}

export default CardBindingPop
