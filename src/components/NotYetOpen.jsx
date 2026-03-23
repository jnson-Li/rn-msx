import React, { useCallback, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { View, Text, Image } from 'react-native'
import { useSelector } from 'react-redux'
import BottomCard from '@/components/BottomCard'
import Button from '@/components/Button'
import UnDevelopDark from '@/assets/images/undeveloped/undevelop_dark.png'
import UnDevelopLight from '@/assets/images/undeveloped/undevelop_light.png'

const NotYetOpen = ({ open, onClose, onConfirm, content, presentKey = 0 }) => {
    const { t } = useTranslation()
    const theme = useSelector((state) => state.user.theme)
    const cardRef = useRef(null)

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

    return (
        <BottomCard ref={cardRef} snapPoints={['38%']} handleChanges={handleSheetChanges}>
            <View className="flex-col gap-5 px-5" style={{ paddingTop: 8 }}>
                <View className="flex-col items-center justify-center">
                    <Image
                        source={theme === 'dark' ? UnDevelopDark : UnDevelopLight}
                        style={{ width: 96, height: 96 }}
                        resizeMode="contain"
                    />
                    <Text className="mt-4 text-center text-[14px] font-[500] text-[--color-text]">
                        {content || t('not_yet_open')}
                    </Text>
                </View>
                <Button
                    title={t('colisting_general_btn_cancel')}
                    type="black"
                    isOutline
                    borderRadius={10}
                    onPress={handleClose}
                />
            </View>
        </BottomCard>
    )
}

export default NotYetOpen
