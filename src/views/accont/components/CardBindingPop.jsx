import React, { useCallback, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { View, Text } from 'react-native'
import BottomCard from '@/components/BottomCard'
import Button from '@/components/Button'
import { jsTheme } from '@/theme/jstheme'
import { useSelector } from 'react-redux'
const CardBindingPop = ({ open, onClose, onConfirm, content }) => {
    const { t } = useTranslation()
    const cardRef = useRef(null)
    const theme = useSelector((state) => state.user.theme)

    useEffect(() => {
        if (open) {
            cardRef.current?.open()
        } else {
            cardRef.current?.close()
        }
    }, [open])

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
        <BottomCard ref={cardRef} snapPoints={['25%']} handleChanges={handleSheetChanges}>
            <View className="flex-col gap-8 px-5" style={{ paddingTop: 8 }}>
                <Text className="mt-2 text-center text-[16px] font-[500] text-[--color-text]">
                    {content || t('xcard_bind_card_before_recharge')}
                </Text>
                <View className="flex-row items-center gap-4">
                    <View className="flex-1">
                        <Button
                            title={t('colisting_general_btn_cancel')}
                            type="black"
                            isOutline
                            borderRadius={10}
                            onPress={handleClose}
                        />
                    </View>
                    <View className="flex-1">
                        <Button
                            title={t('xcard_bind_card')}
                            style={{ backgroundColor: jsTheme[theme].btnBgColor }}
                            fontColor={jsTheme[theme].bgColor}
                            borderRadius={10}
                            onPress={handleConfirm}
                        />
                    </View>
                </View>
            </View>
        </BottomCard>
    )
}

export default CardBindingPop
