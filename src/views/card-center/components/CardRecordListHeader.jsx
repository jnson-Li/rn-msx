import { View } from 'react-native'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'

export default function CardRecordListHeader() {
    const { t } = useTranslation()

    return (
        <View className="h-[28px] w-full flex-row items-center justify-between">
            <AppText
                className="text-[12px] leading-[18px] text-[--color-text-subtle]"
                fontFamily="regular"
            >
                {t('card_center_record_col_name_time')}
            </AppText>
            <AppText
                className="text-[12px] leading-[18px] text-[--color-text-subtle]"
                fontFamily="regular"
            >
                {t('card_center_record_col_amount_benefit')}
            </AppText>
        </View>
    )
}
