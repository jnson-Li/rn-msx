import React, { useCallback, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { View, Pressable } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import AppText from '@/components/AppText'
import BottomCard from '@/components/BottomCard'
import { jsTheme } from '@/theme/jstheme'
import { useSelector } from 'react-redux'
import { scale, verticalScale } from '@/utils/size-matters'

/** 充值是否要求 Xcard 先绑卡。关掉后未绑卡也可进充值页 */
const REQUIRE_BIND_CARD_BEFORE_RECHARGE = false

const CardBindingPop = ({
    open,
    onClose,
    onConfirm,
    content,
    presentKey = 0,
    selectAssetParams,
}) => {
    const { t } = useTranslation()
    const navigation = useNavigation()
    const cardRef = useRef(null)
    const presentedRef = useRef(false)
    const onCloseRef = useRef(onClose)
    const navigationRef = useRef(navigation)
    const contentRef = useRef(content)
    const tRef = useRef(t)
    const selectAssetParamsRef = useRef(selectAssetParams)
    const theme = useSelector((state) => state.user.theme)

    onCloseRef.current = onClose
    navigationRef.current = navigation
    contentRef.current = content
    tRef.current = t
    selectAssetParamsRef.current = selectAssetParams

    useEffect(() => {
        if (!open) {
            // BottomCard.close() 会 Keyboard.dismiss()；仅在弹窗真正打开过时才关
            if (presentedRef.current) {
                presentedRef.current = false
                cardRef.current?.close()
            }
            return
        }

        // 充值绑卡限制关闭时，不弹窗，直接进充值页；全球速汇仍走绑卡提示
        const isTransferPrompt =
            contentRef.current === tRef.current('xcard_bind_card_before_transfer')
        if (!REQUIRE_BIND_CARD_BEFORE_RECHARGE && !isTransferPrompt) {
            onCloseRef.current?.()
            navigationRef.current.navigate('SelectAssetScreen', {
                type: 'receive',
                ...selectAssetParamsRef.current,
            })
            return
        }

        presentedRef.current = true
        cardRef.current?.open()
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
