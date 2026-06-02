import { useMemo } from 'react'
import { View, Pressable, StyleSheet, ScrollView } from 'react-native'
import { useTranslation } from 'react-i18next'
import { KLINE_PERIOD_OPTIONS, type IPeriod } from '../config'
import { useDispatch } from 'react-redux'
import { setPeriod } from '@/store/slices/userslices'
import { setResolution } from '@/store/slices/contractslices'
import AppText from '@/components/AppText'
import { proportionalScale, proportionalVerticalScale } from '@/utils/size-matters'

interface Props {
    period: IPeriod
    loading?: boolean
}

const splitPeriodLabel = (title: string) => {
    const match = title.match(/^(\d+(?:\.\d+)?)(.*)$/u)

    if (!match) {
        return {
            numericText: '',
            unitText: title,
        }
    }

    return {
        numericText: match[1],
        unitText: match[2],
    }
}

export function KLinePeriod(props: Props) {
    const { t, i18n } = useTranslation()
    const { period, loading } = props
    const dispatch = useDispatch()

    const periodList = useMemo(
        () =>
            KLINE_PERIOD_OPTIONS.map((item) => {
                const title = t(item.labelKey)
                const { numericText, unitText } = splitPeriodLabel(title)

                return {
                    period: item.period,
                    numericText,
                    unitText,
                }
            }),
        [i18n.language, t],
    )

    const onPress = (nextPeriod: IPeriod) => {
        if (period === nextPeriod) return
        dispatch(setPeriod(nextPeriod))
        dispatch(setResolution(nextPeriod === 'time' ? '1m' : nextPeriod))
    }

    return (
        <View style={styles.container}>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.btns}
            >
                {periodList.map((item) => (
                    <Pressable
                        key={item.period}
                        disabled={loading}
                        style={styles.btnPeriod}
                        onPress={() => onPress(item.period)}
                    >
                        <AppText
                            className={`${
                                period === item.period
                                    ? 'text-[--color-text]'
                                    : 'text-[--color-text-subtle]'
                            } text-[12px]`}
                        >
                            {item.numericText ? (
                                <AppText useFontForAllLanguages>{item.numericText}</AppText>
                            ) : null}
                            <AppText>{item.unitText}</AppText>
                        </AppText>
                    </Pressable>
                ))}
            </ScrollView>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: proportionalVerticalScale(20),
        height: 42,
    },
    btns: {
        flexDirection: 'row',
    },
    btnPeriod: {
        paddingRight: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
})
