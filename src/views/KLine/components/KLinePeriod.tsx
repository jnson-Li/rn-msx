import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { IPeriod } from '../config'
import { useSelector, useDispatch } from 'react-redux'
import { setPeriod } from '@/store/slices/userslices'
import { setResolution } from '@/store/slices/contractslices'
import { KLineState } from 'rn-kline'

interface ItemT {
    title: string
    period: IPeriod
}
interface Props {
    period: IPeriod
    // setPeriod: (period: IPeriod) => void
    loading?: boolean
    setKLineState: (kLineState: KLineState) => void
}
export function KLinePeriod(props: Props) {
    const { t } = useTranslation()
    const { period, loading, setKLineState } = props
    const { theme } = useSelector((state) => state.user)
    const dispatch = useDispatch()

    const onPress = (item: ItemT) => {
        if (period === item.period) return
        if (item.period !== '1m') {
            setKLineState(KLineState.K_LINE)
        } else {
            setKLineState(KLineState.TIME_LINE)
        }
        dispatch(setPeriod(item.period))
        dispatch(setResolution(item.period))
    }

    const periodList: ItemT[] = [
        {
            period: '1m',
            title: t('kline_period_1min'),
        },
        {
            period: '5m',
            title: t('kline_period_5min'),
        },
        {
            period: '15m',
            title: t('kline_period_15min'),
        },
        {
            period: '30m',
            title: t('kline_period_30min'),
        },
        {
            period: '1h',
            title: t('kline_period_1h'),
        },
        {
            period: '2h',
            title: t('kline_period_2h'),
        },
        {
            period: '1d',
            title: t('kline_period_1day'),
        },
        {
            period: '1W',
            title: t('kline_period_1week'),
        },
        {
            period: '1mo',
            title: t('kline_period_1mon'),
        },
        {
            period: '1y',
            title: t('kline_period_1year'),
        },
    ]

    return (
        <View style={styles.container}>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.btns}
            >
                {periodList.map((item) => (
                    <TouchableOpacity
                        key={item.period}
                        disabled={loading}
                        style={styles.btnPeriod}
                        onPress={() => onPress(item)}
                        // className="border-[--color-border-line] border"
                        // className={`${
                        //     period === item.period
                        //         ? 'border-[--color-text]'
                        //         : 'border-[--color-text-subtle]'
                        // }`}
                    >
                        <Text
                            className={`${
                                period === item.period
                                    ? 'text-[--color-text]'
                                    : 'text-[--color-text-subtle]'
                            } text-[12px]`}
                        >
                            {item.title}
                        </Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        height: 42,
    },
    btns: {
        flexDirection: 'row',
        // borderTopWidth: 1,
        // borderBottomWidth: 1,
        // borderLeftWidth: 1,
        // borderColor: '#d9d9d9',
    },
    btnPeriod: {
        paddingHorizontal: 10,
        alignItems: 'center',
        justifyContent: 'center',
        // borderWidth: 1,
        // borderRadius: 6,
    },
})
