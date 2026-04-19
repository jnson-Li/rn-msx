import React from 'react'
import { View } from 'react-native'
import Button from '@/components/Button'
import { useTranslation } from 'react-i18next'
import { scale, verticalScale } from '@/utils/size-matters'
import AppText from '@/components/AppText'
export default function Stonk100About({ handleTradePress, detailinfo = '5555555' }) {
    const { t } = useTranslation()
    return (
        <View className="flex flex-col justify-between flex-1">
            <View className="px-4 ">
                <AppText fontFamily="medium"
                    className="text-[--color-text-weak] text-[16px] font-[400] leading-[26px]"
                    useFontForAllLanguages
                >
                    {detailinfo && detailinfo}
                </AppText>
            </View>

            <View
                className="border-t border-[--color-border-line]"
                style={{ paddingTop: verticalScale(16), paddingHorizontal: scale(16) }}
            >
                <Button
                    title={t('commonall_modal_btn_trade')}
                    type="black"
                    isRounded
                    fontColor="--color-text-high"
                    onPress={() => {
                        handleTradePress()
                    }}
                ></Button>
            </View>
        </View>
    )
}
