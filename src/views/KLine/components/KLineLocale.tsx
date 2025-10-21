import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { KLineState } from 'rn-kline'
import { useTranslation } from 'react-i18next'
import type { IPeriod } from '../config'
import { setPeriod } from '@/store/slices/userslices'
import { useSelector, useDispatch } from 'react-redux'

interface Props {
    kLineState: KLineState
    setKLineState: (kLineState: KLineState) => void
    // setPeriod: (period: IPeriod) => void
}
export function KLineLocale(props: Props) {
    const { t, i18n } = useTranslation()
    const { kLineState, setKLineState } = props
    const dispatch = useDispatch()

    const onPress = (value: KLineState) => {
        if (value === kLineState) return
        setKLineState(value)
        if (value === KLineState.TIME_LINE) dispatch(setPeriod('1m'))
    }

    // const isZh = i18n.language === 'zh_CN'
    const isTime = kLineState === KLineState.TIME_LINE

    return (
        <View style={styles.container}>
            <View
                style={{
                    display: 'flex',
                    flexDirection: 'row',
                    flex: 1,
                    justifyContent: 'space-around',
                }}
            >
                <View
                    style={{
                        borderRadius: 10,
                        borderColor: '#FF0000',
                        borderWidth: 1,
                        paddingHorizontal: 8,
                        justifyContent: 'center',
                        alignItems: 'center',
                    }}
                >
                    <Text style={{ fontSize: 12, color: '#F0616D' }}>234.55</Text>
                    <Text style={{ fontSize: 12, color: '#F0616D' }}>买入</Text>
                </View>
                <View
                    style={{
                        borderRadius: 10,
                        borderColor: '#26AD75',
                        borderWidth: 1,
                        paddingHorizontal: 8,
                        justifyContent: 'center',
                        alignItems: 'center',
                    }}
                >
                    <Text style={{ fontSize: 12, color: '#26AD75' }}>234.55</Text>
                    <Text style={{ fontSize: 12, color: '#26AD75' }}>买出</Text>
                </View>
            </View>
            <View style={styles.rows}>
                <TouchableOpacity
                    style={styles.item}
                    className={`${isTime ? 'border-[--color-text]' : 'border-[--color-text-subtle]'} border`}
                    onPress={() => onPress(KLineState.TIME_LINE)}
                >
                    <Text
                        className={`${isTime ? 'text-[--color-text]' : 'text-[--color-text-subtle]'} text-[12px]`}
                    >
                        {t('kline_type_line')}
                    </Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={styles.item}
                    className={`${!isTime ? 'border-[--color-text]' : 'border-[--color-text-subtle]'} border`}
                    onPress={() => onPress(KLineState.K_LINE)}
                >
                    <Text
                        className={`${!isTime ? 'text-[--color-text]' : 'text-[--color-text-subtle]'} text-[12px]`}
                    >
                        {t('kline_type_candle')}
                    </Text>
                </TouchableOpacity>
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        height: 40,
        width: '100%',
        display: 'flex',
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    rows: {
        flexDirection: 'row',
    },
    item: {
        height: 36,
        justifyContent: 'center',
        paddingHorizontal: 12,
        marginHorizontal: 5,
        borderRadius: 6,
        borderWidth: 1,
    },
    price: {
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 8,
        borderRadius: 6,
        marginHorizontal: 5,
    },
    text: {
        fontSize: 14,
        color: '#000',
    },
})
