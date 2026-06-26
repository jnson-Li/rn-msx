import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import dayjs from 'dayjs'
import AppText from '@/components/AppText'
import BottomCard from '@/components/BottomCard'
import Button from '@/components/Button'
import DateWheelPicker from '@/components/DateWheelPicker'
import { jsTheme } from '@/theme/jstheme'

const PRESET_DAYS = [7, 30, 90]
const MAX_SPAN = 90
const DATE_FORMAT = 'YYYY-MM-DD'
const CONTENT_HORIZONTAL_PADDING = 20
const DATE_ROW_GAP = 24
const WHEEL_ITEM_HEIGHT = 44
const WHEEL_VISIBLE_COUNT = 5

const pad2 = (value) => String(value).padStart(2, '0')
const formatDate = (date) => dayjs(date).format(DATE_FORMAT)

export const getPresetRange = (days, today = dayjs().startOf('day')) => {
    const end = today
    const start = today.subtract(days - 1, 'day')
    return { start: start.toDate(), end: end.toDate() }
}

export const getDefaultDateRange = (days = 7) => getPresetRange(days)

const matchPreset = (start, end, today) => {
    const endDay = dayjs(end).startOf('day')
    if (!endDay.isSame(today)) return null

    const startDay = dayjs(start).startOf('day')
    for (const days of PRESET_DAYS) {
        if (startDay.isSame(today.subtract(days - 1, 'day'))) return days
    }
    return null
}

const clampRange = (start, end, minDate, maxDate) => {
    let startDay = dayjs(start).startOf('day')
    let endDay = dayjs(end).startOf('day')

    if (startDay.isBefore(minDate)) startDay = minDate
    if (startDay.isAfter(maxDate)) startDay = maxDate
    if (endDay.isBefore(minDate)) endDay = minDate
    if (endDay.isAfter(maxDate)) endDay = maxDate
    if (startDay.isAfter(endDay)) startDay = endDay

    if (endDay.diff(startDay, 'day') > MAX_SPAN - 1) {
        startDay = endDay.subtract(MAX_SPAN - 1, 'day')
        if (startDay.isBefore(minDate)) startDay = minDate
    }

    return { start: startDay.toDate(), end: endDay.toDate() }
}

const buildYearOptions = (minDate, maxDate) => {
    const options = []
    for (let year = minDate.year(); year <= maxDate.year(); year += 1) {
        options.push(String(year))
    }
    return options
}

const buildMonthOptions = (year, minDate, maxDate) => {
    const start = year === minDate.year() ? minDate.month() + 1 : 1
    const end = year === maxDate.year() ? maxDate.month() + 1 : 12
    const options = []
    for (let month = start; month <= end; month += 1) {
        options.push(String(month))
    }
    return options
}

const buildDayOptions = (year, month, minDate, maxDate) => {
    const daysInMonth = dayjs(`${year}-${pad2(month)}-01`).daysInMonth()
    const start = year === minDate.year() && month === minDate.month() + 1 ? minDate.date() : 1
    const end =
        year === maxDate.year() && month === maxDate.month() + 1 ? maxDate.date() : daysInMonth
    const options = []
    for (let day = start; day <= end; day += 1) {
        options.push(pad2(day))
    }
    return options
}

/**
 * 底部弹出的日期范围选择器。
 *
 * 规则：
 * - 打开默认最近 7 天，结束日为今天。
 * - 上方日期框与下方滚轮实时同步，点击日期框切换滚轮编辑对象。
 * - 最大跨度 90 天，结束日不得晚于今天。
 * - 当选区不再匹配 7/30/90 预设时，预设按钮全部取消选中。
 */
export default function DateRangePickerSheet({
    isOpen,
    onClose,
    onConfirm,
    startDate,
    endDate,
    snapPoint = 60,
}) {
    const { t } = useTranslation()
    const { width: screenWidth } = useWindowDimensions()
    const insets = useSafeAreaInsets()
    const theme = useSelector((state) => state.user.theme)
    const themeColors = jsTheme[theme]
    const sheetRef = useRef(null)
    const isSheetVisibleRef = useRef(false)
    const contentWidth = screenWidth - CONTENT_HORIZONTAL_PADDING * 2
    const dateFieldWidth = (contentWidth - DATE_ROW_GAP * 2 - 14) / 2

    const today = useMemo(() => dayjs().startOf('day'), [isOpen])
    const minDate = useMemo(() => today.subtract(MAX_SPAN - 1, 'day'), [today])
    const maxDate = today

    const [start, setStart] = useState(() => getPresetRange(7, dayjs().startOf('day')).start)
    const [end, setEnd] = useState(() => getPresetRange(7, dayjs().startOf('day')).end)
    const [editing, setEditing] = useState('end')
    const [preset, setPreset] = useState(7)

    useEffect(() => {
        if (isOpen) {
            const frame = requestAnimationFrame(() => {
                sheetRef.current?.open()
            })
            return () => cancelAnimationFrame(frame)
        }
        if (isSheetVisibleRef.current) {
            sheetRef.current?.close()
        }
    }, [isOpen])

    useEffect(() => {
        if (!isOpen) return

        if (startDate && endDate) {
            const range = clampRange(
                dayjs(startDate).toDate(),
                dayjs(endDate).toDate(),
                minDate,
                maxDate,
            )
            setStart(range.start)
            setEnd(range.end)
            setPreset(matchPreset(range.start, range.end, today))
        } else {
            const range = getPresetRange(7, today)
            setStart(range.start)
            setEnd(range.end)
            setPreset(7)
        }
        setEditing('end')
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen])

    const handleSheetChanges = useCallback(
        (visible) => {
            isSheetVisibleRef.current = visible
            if (!visible) onClose?.()
        },
        [onClose],
    )

    const handleSheetDismiss = useCallback(() => {
        isSheetVisibleRef.current = false
        onClose?.()
    }, [onClose])

    const applyEditingDate = useCallback(
        (nextDate) => {
            let next = dayjs(nextDate).startOf('day')
            if (next.isBefore(minDate)) next = minDate
            if (next.isAfter(maxDate)) next = maxDate

            let nextStart
            let nextEnd

            if (editing === 'start') {
                nextStart = next
                nextEnd = dayjs(end).startOf('day')
                if (nextStart.isAfter(nextEnd)) nextEnd = nextStart
                if (nextEnd.diff(nextStart, 'day') > MAX_SPAN - 1) {
                    nextEnd = nextStart.add(MAX_SPAN - 1, 'day')
                    if (nextEnd.isAfter(maxDate)) nextEnd = maxDate
                }
            } else {
                nextEnd = next
                nextStart = dayjs(start).startOf('day')
                if (nextEnd.isBefore(nextStart)) nextStart = nextEnd
                if (nextEnd.diff(nextStart, 'day') > MAX_SPAN - 1) {
                    nextStart = nextEnd.subtract(MAX_SPAN - 1, 'day')
                    if (nextStart.isBefore(minDate)) nextStart = minDate
                }
            }

            setStart(nextStart.toDate())
            setEnd(nextEnd.toDate())
            setPreset(matchPreset(nextStart, nextEnd, today))
        },
        [editing, end, maxDate, minDate, start, today],
    )

    const editingDate = useMemo(
        () => dayjs(editing === 'start' ? start : end).startOf('day'),
        [editing, start, end],
    )

    const yearOptions = useMemo(() => buildYearOptions(minDate, maxDate), [minDate, maxDate])
    const monthOptions = useMemo(
        () => buildMonthOptions(editingDate.year(), minDate, maxDate),
        [editingDate, minDate, maxDate],
    )
    const dayOptions = useMemo(
        () => buildDayOptions(editingDate.year(), editingDate.month() + 1, minDate, maxDate),
        [editingDate, minDate, maxDate],
    )

    const commitWheel = useCallback(
        (part) => {
            const year = part.year ?? editingDate.year()
            const month = part.month ?? editingDate.month() + 1
            const maxDayInMonth = dayjs(`${year}-${pad2(month)}-01`).daysInMonth()
            const day = Math.min(part.day ?? editingDate.date(), maxDayInMonth)
            const nextDate = dayjs(`${year}-${pad2(month)}-${pad2(day)}`, DATE_FORMAT)
            applyEditingDate(nextDate.toDate())
        },
        [applyEditingDate, editingDate],
    )

    const wheelColumns = useMemo(
        () => [
            {
                key: 'year',
                data: yearOptions,
                value: String(editingDate.year()),
                onChange: (value) => commitWheel({ year: Number(value) }),
            },
            {
                key: 'month',
                data: monthOptions,
                value: String(editingDate.month() + 1),
                onChange: (value) => commitWheel({ month: Number(value) }),
            },
            {
                key: 'day',
                data: dayOptions,
                value: pad2(editingDate.date()),
                onChange: (value) => commitWheel({ day: Number(value) }),
            },
        ],
        [commitWheel, dayOptions, editingDate, monthOptions, yearOptions],
    )

    const presetOptions = useMemo(
        () =>
            PRESET_DAYS.map((days) => ({
                days,
                label:
                    days === 7
                        ? t('date_range_picker_last_7_days')
                        : days === 30
                          ? t('date_range_picker_last_30_days')
                          : t('date_range_picker_last_90_days'),
            })),
        [t],
    )

    const handlePresetPress = useCallback(
        (days) => {
            const range = getPresetRange(days, today)
            const clamped = clampRange(range.start, range.end, minDate, maxDate)
            setStart(clamped.start)
            setEnd(clamped.end)
            setPreset(days)
            setEditing('end')
        },
        [maxDate, minDate, today],
    )

    const handleReset = useCallback(() => {
        handlePresetPress(7)
    }, [handlePresetPress])

    const handleConfirm = useCallback(() => {
        onConfirm?.({
            start,
            end,
            startText: formatDate(start),
            endText: formatDate(end),
        })
        sheetRef.current?.close()
        onClose?.()
    }, [end, onClose, onConfirm, start])

    const renderDateField = (field) => {
        const isActive = editing === field
        const value = field === 'start' ? start : end

        return (
            <Pressable
                onPress={() => setEditing(field)}
                className={`h-[30px] items-center justify-center bg-[--color-background-primary100] rounded-[8px] px-[16px] py-[6px] ${
                    isActive ? 'border border-[--color-text]' : 'border border-transparent '
                }`}
                style={{ width: dateFieldWidth }}
            >
                <AppText
                    className="w-full text-center text-[14px] leading-[18px] text-[--color-text]"
                    fontFamily="regular"
                    numberOfLines={1}
                    useFontForAllLanguages
                >
                    {formatDate(value)}
                </AppText>
            </Pressable>
        )
    }

    return (
        <BottomCard
            ref={sheetRef}
            name="dateRangePicker"
            snapPoints={[`${snapPoint}%`]}
            scrollEnabled={false}
            enableDynamicSizing={false}
            enableContentPanningGesture={false}
            handleChanges={handleSheetChanges}
            handleDismiss={handleSheetDismiss}
        >
            <View className="w-full flex-1">
                <View className="w-full items-center gap-[24px]">
                    <View className="w-full items-center gap-[20px]">
                        <AppText
                            className="text-center text-[16px] text-[--color-text]"
                            fontFamily="medium"
                        >
                            {t('date_range_picker_title')}
                        </AppText>

                        <View
                            className="flex-row items-center gap-[12px]"
                            style={{ width: contentWidth }}
                        >
                            {presetOptions.map((item) => {
                                const isSelected = preset === item.days

                                return (
                                    <Pressable
                                        key={item.days}
                                        onPress={() => handlePresetPress(item.days)}
                                        className={`h-[30px] flex-1 items-center bg-[--color-background-primary100] justify-center rounded-[8px] border px-[12px] ${
                                            isSelected
                                                ? 'border-[--color-text]'
                                                : 'border-transparent '
                                        }`}
                                    >
                                        <AppText
                                            className="text-[12px] text-[--color-text]"
                                            fontFamily="medium"
                                        >
                                            {item.label}
                                        </AppText>
                                    </Pressable>
                                )
                            })}
                        </View>

                        <View
                            className="flex-row items-center justify-center"
                            style={{ width: contentWidth, gap: DATE_ROW_GAP }}
                        >
                            {renderDateField('start')}
                            <AppText
                                className="shrink-0 text-[14px] leading-[20px] text-[--color-text]"
                                fontFamily="regular"
                            >
                                {t('date_range_picker_to')}
                            </AppText>
                            {renderDateField('end')}
                        </View>
                    </View>

                    <View style={{ width: contentWidth, paddingHorizontal: 4 }}>
                        {isOpen ? (
                            <DateWheelPicker
                                columns={wheelColumns}
                                resyncKey={editing}
                                itemHeight={WHEEL_ITEM_HEIGHT}
                                visibleCount={WHEEL_VISIBLE_COUNT}
                                activeColor={themeColors.colorText}
                                inactiveColor={themeColors.colorTextDisabled}
                                lineColor={themeColors.colorBorderLine}
                            />
                        ) : null}
                    </View>
                </View>

                <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    marginTop: 'auto',
                    paddingTop: 24,
                    paddingBottom: Math.max(insets.bottom, 20),
                }}>
                    <View style={{ flex: 1 }}>
                        <Button
                            type="disable"
                            title={t('date_range_picker_reset')}
                            isRounded
                            height={40}
                            onPress={handleReset}
                        />
                    </View>
                    <View style={{ flex: 1 }}>
                        <Button
                            type="black"
                            title={t('commonall_filter_btn_apply')}
                            fontColor={theme === 'dark' ? '#000' : '#fff'}
                            isRounded
                            height={40}
                            onPress={handleConfirm}
                        />
                    </View>
                </View>
            </View>
        </BottomCard>
    )
}
