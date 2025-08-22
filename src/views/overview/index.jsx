import React, { useCallback, useEffect, useState, useRef } from 'react'
import {
    Text,
    View,
    ScrollView,
    TouchableOpacity,
    StyleSheet,
    Dimensions,
    Platform,
} from 'react-native'
import { map, uniqBy } from 'lodash-es'
import { Image } from 'expo-image'
import UsStockLineChart from './components/UsStockLineChart'
import UsStockBarChart from './components/UsStockBarChart'
import UsStockPieChart from './components/UsStockPieChart'
import MyChart from './components/MyChart'
import { useIsFocused } from '@react-navigation/native'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
dayjs.extend(utc)
import { getUsStockAssets, getUsStockAssetStatistics } from '@/api/overview'
import { formatNumber, addressAbbreviationOther } from '@/utils/utils.js'
import { HStack, VStack, Spinner } from '@/components/ui'
import Icon from '@/components/Icon'
import { useNavigation } from '@react-navigation/core'
import { useTranslation } from 'react-i18next'
import SkeletonLoading from 'expo-skeleton-loading'
import { useToast } from '@/hooks/useToast.jsx'
import { useSelector, useDispatch } from 'react-redux'
import DateTimePicker from '@react-native-community/datetimepicker'
import inter from '@/assets/iconfont/Inter_18pt-Light.ttf'
import DropdownSelector from '@/components/DropdownSelector'
import { log } from '@react-native-firebase/crashlytics'
import { Circle, useFont, Text as SkiaText } from '@shopify/react-native-skia'
// 判断值是否为有效数值
const isValidValue = (value) => {
    return value !== null && value !== undefined && !isNaN(value)
}
// 格式化金额显示
const formatAmount = (value, prefix = '$', showSign = false) => {
    if (!isValidValue(value)) {
        return '--'
    }

    const absValue = Math.abs(value)
    if (value == 0) return `${prefix}0`
    const sign = showSign ? (value > 0 ? '+' : '-') : ''
    return `${sign}${prefix}${absValue}`
}

// 格式化百分比显示
const formatPercentage = (value) => {
    if (!isValidValue(value)) {
        return '--'
    }

    const absValue = Math.abs(value)
    const sign = value >= 0 ? '+' : '-'
    return `${sign}${absValue}%`
}
const AssetDetails = ({ categoryPosition }) => {
    const { t } = useTranslation()
    const toast = useToast()
    const font = useFont(inter, 12)
    const isFocused = useIsFocused()
    const dispatch = useDispatch()
    const theme = useSelector((state) => state.user.theme)
    const [assetStatistics, setAssetStatistics] = useState(null)
    // const [dateRange, setDateRange] = useState(dayjs().subtract(1, 'day').date())
    const [refreshing, setRefreshing] = useState(false)
    const navigation = useNavigation()
    const [loadMoreLoading, setLoadMoreLoading] = useState(false)
    const [assetSymbol, setAssetSymbol] = useState('')
    const [assetOptions, setAssetOptions] = useState([
        { key: '', label: t('commonall_column_tab_all') },
    ])
    const [startValue, setStartValue] = useState(new Date())
    const [endValue, setEndValue] = useState(new Date())
    const [minDate, setMinDate] = useState(new Date())
    const [maxDate, setMaxDate] = useState(new Date())
    const [currentClassify, setCurrentClassify] = useState(assetOptions[0])
    const [cumulativeGain, setCumulativeGain] = useState(0)
    const [dayEarnings, setDayEarnings] = useState([{ day: '2025-10-03', highTmp: 100 }])
    const [lastDayEarnings, setLastDayEarnings] = useState(null)
    const [accEarnings, setAccEarnings] = useState(null)
    const [assetTrends, setAssetTrends] = useState([{ day: '2025-10-03', highTmp: 100 }])

    useEffect(() => {
        // 默认选择从上一天开始往前一周
        const now = new Date() // 当前时间·
        const yesterday = new Date(now) // 复制当前时间
        const yesterday8 = new Date(now) // 复制当前时间
        yesterday.setDate(now.getDate() - 1)
        yesterday8.setDate(now.getDate() - 9)
        setStartValue(yesterday8)
        setEndValue(yesterday)
        setMinDate(yesterday8)
        setMaxDate(yesterday)
        fetchUsStockAssets(yesterday8, yesterday, '')
        fetchUsStockAssetStatistics()
    }, [])

    console.log('[ startValue ] >', startValue)
    console.log('[ endValue ] >', endValue)
    const fetchUsStockAssetStatistics = async () => {
        const response = await getUsStockAssetStatistics({
            symbol: assetSymbol,
        })
        console.log('[ response.data ] >', response.data)
        if (response.data) {
            setAssetStatistics(response.data)
            if (response?.data?.assetProportion) {
                setAssetOptions((prev) => {
                    return [
                        ...prev,
                        ...response.data.assetProportion.map((item) => ({
                            key: item.symbol,
                            label: item.symbol == 'USD' ? 'USD' : item.symbol + '.M',
                        })),
                    ]
                })
            }
        }
    }

    const fetchUsStockAssets = useCallback(
        async (startTime, endTime, symbol = currentClassify.key) => {
            try {
                const response = await getUsStockAssets({
                    symbol: symbol,
                    startTime: startTime.getTime() || startValue.getTime(),
                    endTime: endTime.getTime() || endValue.getTime(),
                })
                if (response.data) {
                    console.log('API返回数据:', response.data)
                    setAccEarnings(response.data.accEarnings)
                    setCumulativeGain(
                        response.data.accEarnings[response.data.accEarnings.length - 1]?.v,
                    )
                    setDayEarnings(
                        response.data.dayEarnings.map((item, index) => {
                            return {
                                day: dayjs(item.t).format('YYYY-MM-DD'),
                                highTmp: Number(item.v),
                            }
                        }),
                    )
                    let lastDayEarnings =
                        response.data.dayEarnings[response.data.dayEarnings.length - 1]
                    setLastDayEarnings(lastDayEarnings)
                    setAssetTrends(
                        response.data.assetTrends.map((item, index) => {
                            return {
                                day: dayjs(item.t).format('YYYY-MM-DD'),
                                highTmp: Number(item.v),
                            }
                        }),
                    )
                } else if (response.code === 4000) {
                    setAssetStatistics(null)
                    toast.show({
                        message: t('stonks_assets_no_data'),
                        type: 'error',
                        duration: 2000,
                        position: 'top',
                        offset: -20,
                    })
                }
            } catch (error) {
                console.error('获取美股资产数据错误:', error)
            }
        },
        [currentClassify.key, startValue, endValue],
    )
    const onChangeStart = (date, dateString) => {
        console.log('onChangeStart', dateString)
        if (dateString.getTime() == startValue.getTime()) return
        setStartValue(dateString)
        fetchUsStockAssets(dateString, endValue)
    }
    const onChangeEnd = (date, dateString) => {
        console.log('onChangeEnd', dateString)
        if (dateString.getTime() == endValue.getTime()) return
        setEndValue(dateString)
        fetchUsStockAssets(startValue, dateString)
    }

    const handleChange = (opction) => {
        if (opction.key == currentClassify.key) {
            return
        }
        console.log('opction--------------', opction)
        setCurrentClassify(opction)

        // 直接传递新的symbol值，避免使用状态中的旧值
        fetchUsStockAssets(startValue, endValue, opction.key)
        // fetchUsStockAssetStatistics()
    }
    return (
        <ScrollView automaticallyAdjustKeyboardInsets={true} className="w-full h-full px-4">
            <VStack>
                <Text className="text-[--color-text] my-4 text-[16px]">
                    {t('stonks_assets_view_assets')}
                </Text>
                <DropdownSelector
                    renderTrigger={() => (
                        <View className="w-full h-14 rounded-md px-4 gap-2 flex-row justify-between items-center bg-[--color-background-primary100] ">
                            <HStack className="items-center justify-center gap-2">
                                <Text className={`text-[--color-text] text-[14px] font-[500]`}>
                                    {currentClassify.label}
                                </Text>
                            </HStack>
                            <Icon className=" text-[--color-text-weak]" size={14} icon="&#xe640;" />
                        </View>
                    )}
                    renderItem={(item) => (
                        <View className="flex-row items-center w-full px-4 h-14">
                            <Text className={`text-[--color-text] text-[14px] font-[500]`}>
                                {item.label}
                            </Text>
                        </View>
                    )}
                    options={assetOptions}
                    dropdownStyle={{
                        top: 50,
                        maxHeight: 350,
                    }}
                    defaultSelectedKey={currentClassify.label}
                    onSelect={(opction) => {
                        handleChange(opction)
                        // setActiveTab(Number(opction.key))
                    }}
                />
            </VStack>
            <VStack>
                <Text className="text-[--color-text] my-4 text-[16px]">
                    {t('swaptrade_market_input_label_period')}
                </Text>
                <HStack className="items-center w-full">
                    <DateTimePicker
                        value={startValue}
                        mode="date" // 可选 'date' | 'time' | 'datetime'
                        display={'default'}
                        onChange={onChangeStart}
                        locale="zh-CN"
                        maximumDate={endValue}
                    />
                    <Text className="text-[--color-text] ml-8 text-[16px]">-</Text>
                    <DateTimePicker
                        value={endValue}
                        mode="date" // 可选 'date' | 'time' | 'datetime'
                        display={'default'}
                        onChange={onChangeEnd}
                        locale="zh-CN"
                        maximumDate={maxDate}
                        minimumDate={startValue}
                    />
                </HStack>
            </VStack>

            <ScrollView
                automaticallyAdjustKeyboardInsets={true}
                showsHorizontalScrollIndicator={false}
                horizontal={true}
                className="my-10"
            >
                <VStack className="items-start justify-center gap-2">
                    <Text className="text-[18px] text-[--color-text-primary] lg:text-[16px] text-nowrap">
                        {t('stonks_assets_today_earnings')}
                    </Text>
                    <Text className="text-[30px] font-bold lg:text-[20px]">
                        {formatAmount(assetStatistics?.todayEarnings, '$', true)}
                    </Text>
                    <HStack
                        className={` px-[8px] py-1 rounded-[4px] items-center ${
                            isValidValue(assetStatistics?.todayEarningsRate)
                                ? assetStatistics?.todayEarningsRate >= 0
                                    ? 'bg-[--color-border-down-t30]'
                                    : ' bg-[--color-border-up-t30]'
                                : 'bg-[--color-border-header3]'
                        }`}
                    >
                        {isValidValue(assetStatistics?.todayEarningsRate) ? (
                            <>
                                {assetStatistics?.todayEarningsRate >= 0 ? (
                                    <Icon
                                        className=" text-[--color-text-weak]"
                                        size={14}
                                        icon="&#xe611;"
                                    />
                                ) : (
                                    <Icon
                                        className=" text-[--color-text-weak]"
                                        size={14}
                                        icon="&#xe666;"
                                    />
                                )}
                                <Text
                                    className={`text-[14px] ${
                                        isValidValue(assetStatistics?.todayEarningsRate)
                                            ? assetStatistics?.todayEarningsRate >= 0
                                                ? 'text-[--color-text-up] '
                                                : 'text-[--color-text-down] '
                                            : 'text-[--color-text-primary]'
                                    }`}
                                >
                                    {formatPercentage(assetStatistics?.todayEarningsRate)}
                                </Text>
                            </>
                        ) : (
                            <Text>--</Text>
                        )}
                    </HStack>
                </VStack>
                <View className="w-[1px] h-[64px] bg-[--color-background-primary100] flex-shrink-0 mx-8"></View>
                <VStack className="items-start justify-center gap-2">
                    <Text className="text-[18px] text-[--color-text-primary] lg:text-[16px]">
                        {t('stonks_assets_monthly_earnings')}
                    </Text>
                    <Text className="text-[30px] font-bold lg:text-[20px]">
                        {formatAmount(assetStatistics?.monthEarnings, '$', true)}
                    </Text>
                    <HStack
                        className={` px-[8px] py-1 rounded-[4px] items-center ${
                            isValidValue(assetStatistics?.monthEarningsRate)
                                ? assetStatistics?.monthEarningsRate >= 0
                                    ? ' bg-[--color-border-down-t30]'
                                    : ' bg-[--color-border-up-t30]'
                                : ' bg-[--color-border-header3]'
                        }`}
                    >
                        {isValidValue(assetStatistics?.monthEarningsRate) ? (
                            <HStack className="items-center">
                                {assetStatistics?.monthEarningsRate >= 0 ? (
                                    <Icon
                                        className=" text-[--color-text-weak]"
                                        size={14}
                                        icon="&#xe611;"
                                    />
                                ) : (
                                    <Icon
                                        className=" text-[--color-text-weak]"
                                        size={14}
                                        icon="&#xe666;"
                                    />
                                )}
                                <Text
                                    className={`text-[14px] ${
                                        isValidValue(assetStatistics?.monthEarningsRate)
                                            ? assetStatistics?.monthEarningsRate >= 0
                                                ? 'text-[--color-text-up] '
                                                : 'text-[--color-text-down] '
                                            : 'text-[--color-text-primary] '
                                    }`}
                                >
                                    {formatPercentage(assetStatistics?.monthEarningsRate)}
                                </Text>
                            </HStack>
                        ) : (
                            <Text>--</Text>
                        )}
                    </HStack>
                </VStack>
                <View className="w-[1px] h-[64px] bg-[--color-background-primary100] flex-shrink-0 mx-8"></View>
                <VStack>
                    <Text className="text-[18px] lg:text-[16px]">
                        {t('swaptrade_market_placeorder_label_balance')}
                    </Text>
                    <View className="flex items-end gap-[12px] justify-between">
                        <Text className="text-[30px] font-bold lg:text-[20px]">
                            {formatAmount(assetStatistics?.balance)}
                        </Text>
                    </View>
                </VStack>
            </ScrollView>

            <View className="border h-[460px] border-[--color-background-primary100] rounded-[16px] p-[24px]">
                <VStack className=" h-[100px] mb-[20px]">
                    <Text className="text-[18px] font-bold">
                        {t('stonks_assets_total_earnings')}
                    </Text>
                    <View className="flex-row items-end gap-[12px] mt-4 justify-between">
                        <Text
                            className={`font-bold text-[30px] ${
                                cumulativeGain > 0
                                    ? 'text-[--color-text-up]'
                                    : 'text-[--color-text-down]'
                            }`}
                        >
                            {formatAmount(cumulativeGain, '$', true)}
                        </Text>
                        <View className="flex-row items-center gap-[4px]">
                            <View className="w-[6px] h-[6px] bg-[#8a91ff] rounded-full"></View>
                            <Text className="text-[#8a91ff]">
                                {t('stonks_assets_total_earnings')}
                            </Text>
                        </View>
                    </View>
                </VStack>
                <UsStockLineChart dayEarnings={dayEarnings} />
                <HStack className="justify-between item-center">
                    <Text className="text-[--color-text-weak] ">
                        {dayjs(startValue).format('YYYY-MM-DD')}
                    </Text>
                    <Text className="text-[--color-text-weak] ">
                        {dayjs(endValue).format('YYYY-MM-DD')}
                    </Text>
                </HStack>
            </View>

            <View className="border h-[460px] mt-10 border-[--color-background-primary100] rounded-[16px] p-[24px]">
                <VStack className=" h-[100px] mb-[20px]">
                    <Text className="text-[18px] font-bold">
                        {t('stonks_assets_daily_earnings')}
                    </Text>
                    <View className="flex-row items-end gap-[12px] mt-4 justify-between">
                        <Text
                            className={`font-bold text-[30px] ${
                                lastDayEarnings > 0
                                    ? 'text-[--color-text-up]'
                                    : 'text-[--color-text-down]'
                            }`}
                        >
                            {formatAmount(lastDayEarnings?.v, '$', true)}
                        </Text>
                        <HStack className="items-center gap-4">
                            <View className="flex-row items-center gap-[4px]">
                                <View className="w-[6px] h-[6px] bg-[--color-text-up] rounded-full"></View>
                                <Text className="text-[--color-text-up]">
                                    {t('trade_input_text_gain')}
                                </Text>
                            </View>
                            <View className="flex-row items-center gap-[4px]">
                                <View className="w-[6px] h-[6px] bg-[--color-text-down] rounded-full"></View>
                                <Text className="text-[--color-text-down]">
                                    {t('trade_input_text_loss')}
                                </Text>
                            </View>
                        </HStack>
                    </View>
                </VStack>
                <UsStockBarChart dayEarnings={dayEarnings} />
                <HStack className="justify-between item-center">
                    <Text className="text-[--color-text-weak] ">
                        {dayjs(startValue).format('YYYY-MM-DD')}
                    </Text>
                    <Text className="text-[--color-text-weak] ">
                        {dayjs(endValue).format('YYYY-MM-DD')}
                    </Text>
                </HStack>
            </View>
            <View className="border h-[460px] mt-10 border-[--color-background-primary100] rounded-[16px] p-[24px]">
                <VStack className=" h-[50px] mb-[20px]">
                    <Text className="text-[18px] font-bold">{t('stonks_assets_distribution')}</Text>
                </VStack>
                <UsStockPieChart
                    assetProportion={assetStatistics?.assetProportion}
                    valuationTotal={assetStatistics?.valuationTotal}
                />
            </View>
            <View className="border h-[460px] border-[--color-background-primary100] mt-10 rounded-[16px] p-[24px]">
                <VStack className=" h-[100px] mb-[20px]">
                    <Text className="text-[18px] font-bold">{t('stonks_asset')}</Text>
                    <View className="flex-row items-end gap-[12px] mt-4 justify-between">
                        <Text
                            className={`font-bold text-[30px] ${
                                assetStatistics?.valuationTotal > 0
                                    ? 'text-[--color-text-up]'
                                    : 'text-[--color-text-down]'
                            }`}
                        >
                            {formatAmount(assetStatistics?.valuationTotal)}
                        </Text>
                        <View className="flex-row items-center gap-[4px]">
                            <View className="w-[6px] h-[6px] bg-[#8a91ff] rounded-full"></View>
                            <Text className="text-[#8a91ff]">{t('commonall_column_tab_all')}</Text>
                        </View>
                    </View>
                </VStack>
                <UsStockLineChart dayEarnings={assetTrends} />
                <HStack className="justify-between item-center">
                    <Text className="text-[--color-text-weak] ">
                        {dayjs(startValue).format('YYYY-MM-DD')}
                    </Text>
                    <Text className="text-[--color-text-weak] ">
                        {dayjs(endValue).format('YYYY-MM-DD')}
                    </Text>
                </HStack>
            </View>
            <View className="mt-[12px] h-20 w-full"></View>
        </ScrollView>
    )
}

export default AssetDetails
