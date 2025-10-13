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
            {/* <TouchableOpacity
                style={[styles.item, { borderColor: !isZh ? '#d9d9d9' : '#1677ff' }]}
                onPress={() => i18n.changeLanguage('zh_CN')}
            >
                <Text style={[styles.text, { color: !isZh ? '#000' : '#1677ff' }]}>中文</Text>
            </TouchableOpacity>
            <TouchableOpacity
                style={[styles.item, { borderColor: isZh ? '#d9d9d9' : '#1677ff' }]}
                onPress={() => i18n.changeLanguage('en_US')}
            >
                <Text style={[styles.text, { color: isZh ? '#000' : '#1677ff' }]}>English</Text>
            </TouchableOpacity> */}
        </View>
    )
}

const styles = StyleSheet.create({
    rows: {
        height: 40,
        flexDirection: 'row',
        justifyContent: 'flex-end',
        marginVertical: 16,
    },
    item: {
        height: 36,
        justifyContent: 'center',
        paddingHorizontal: 12,
        marginHorizontal: 5,
        borderRadius: 6,
        borderWidth: 1,
    },
    text: {
        fontSize: 14,
        color: '#000',
    },
})
