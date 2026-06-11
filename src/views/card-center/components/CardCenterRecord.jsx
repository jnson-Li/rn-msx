import { useCallback, useLayoutEffect, useState } from 'react'
import { Pressable, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useNavigation } from '@react-navigation/native'
import dayjs from 'dayjs'
import AppText from '@/components/AppText'
import DateRangePickerSheet from '@/components/DateRangePickerSheet'
import CardFilterIcon from '@/assets/icon/card/CardFilterIcon'
import CardCouponFilterBar from './CardCouponFilterBar'
import CardFilterSheet from './CardFilterSheet'
import CardRecordList from './CardRecordList'
import CardRecordListHeader from './CardRecordListHeader'
import useCardCouponFilters from '../hooks/useCardCouponFilters'
import useCardRecordList from '../hooks/useCardRecordList'

const getDefaultDateRange = () => {
    const end = dayjs().startOf('day')
    const start = end.subtract(6, 'day')
    return {
        start: start.format('YYYY-MM-DD'),
        end: end.format('YYYY-MM-DD'),
    }
}

export default function CardCenterRecord() {
    const { t } = useTranslation()
    const navigation = useNavigation()
    const [dateRange, setDateRange] = useState(getDefaultDateRange)
    const [isDatePickerOpen, setIsDatePickerOpen] = useState(false)
    const {
        selectedTypeKey,
        activeSheet,
        setActiveSheet,
        selectedTypeLabel,
        typeOptions,
        handleSheetSelect,
    } = useCardCouponFilters()

    const { records, initialLoading, refreshing, loadingMore, loadMore, onRefresh } =
        useCardRecordList({
            typeKey: selectedTypeKey,
            dateRange,
        })

    const handleOpenDatePicker = useCallback(() => {
        setActiveSheet(null)
        setIsDatePickerOpen(true)
    }, [setActiveSheet])

    useLayoutEffect(() => {
        navigation.setOptions({
            headerRight: () => (
                <Pressable onPress={handleOpenDatePicker} hitSlop={8}>
                    <CardFilterIcon size={20} />
                </Pressable>
            ),
        })
    }, [navigation, handleOpenDatePicker])

    return (
        <View className="flex-1 bg-[--bg-color]">
            <View className="gap-[8px] px-[20px] pt-[16px]">
                <CardCouponFilterBar
                    variant="record"
                    typeLabel={selectedTypeLabel}
                    onPressType={() => setActiveSheet('type')}
                />
                <Pressable
                    className="flex-row items-center gap-[4px] py-[3px]"
                    onPress={handleOpenDatePicker}
                >
                    <AppText
                        className="text-[12px] leading-[18px] text-[--color-text-subtle]"
                        fontFamily="regular"
                        useFontForAllLanguages
                    >
                        {dateRange.start}
                    </AppText>
                    <AppText
                        className="text-[12px] leading-[18px] text-[--color-text-subtle]"
                        fontFamily="regular"
                    >
                        {t('card_center_record_date_to')}
                    </AppText>
                    <AppText
                        className="text-[12px] leading-[18px] text-[--color-text-subtle]"
                        fontFamily="regular"
                        useFontForAllLanguages
                    >
                        {dateRange.end}
                    </AppText>
                </Pressable>
            </View>

            <View className="mt-[20px] flex-1 gap-[4px] px-[20px]">
                <CardRecordListHeader />
                <CardRecordList
                    loading={initialLoading}
                    refreshing={refreshing}
                    loadingMore={loadingMore}
                    data={records}
                    onRefresh={onRefresh}
                    onEndReached={loadMore}
                />
            </View>

            <CardFilterSheet
                isOpen={activeSheet === 'type'}
                sheetType="type"
                options={typeOptions}
                selectedKey={selectedTypeKey}
                onClose={() => setActiveSheet(null)}
                onSelect={handleSheetSelect}
            />

            <DateRangePickerSheet
                isOpen={isDatePickerOpen}
                startDate={dateRange.start}
                endDate={dateRange.end}
                onClose={() => setIsDatePickerOpen(false)}
                onConfirm={({ startText, endText }) => {
                    setDateRange({ start: startText, end: endText })
                }}
            />
        </View>
    )
}
