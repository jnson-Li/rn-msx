import { useState, useEffect, useContext } from 'react'
import { AlertContext } from '@/layout/AlertContext'
import { Image } from 'expo-image'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Icon from '@/components/Icon'

import { getDepositWithdrawRecord } from '@/api/us-trade.js'
import { useTranslation } from 'react-i18next'
import { getFormatTimeStr } from '@/utils/data.js'
import frameLightPic from '@/assets/images/frame-light.png'
import frameDarkPic from '@/assets/images/frame-dark.png'
import { useSelector, useDispatch } from 'react-redux'
import {
    Text,
    View,
    TouchableWithoutFeedback,
    TouchableOpacity,
    StyleSheet,
    FlatList,
    Dimensions,
} from 'react-native'
const HistoryPop = ({ route, navigation }) => {
    const insets = useSafeAreaInsets()
    const { type, name } = route.params
    const { t } = useTranslation()
    const { showAlert } = useContext(AlertContext)
    const [loading, setLoading] = useState(false)
    const [history, setHistory] = useState([])
    const theme = useSelector((state) => state.user.theme)

    useEffect(() => {
        getHistory()
    }, [])

    const getHistory = async () => {
        // type: 2 充币记录 1 提币记录
        setLoading(true)
        try {
            const res = await getDepositWithdrawRecord({
                type: type === 'receive' ? 2 : 1,
            })
            console.log('[ 充值历史 ] >', res)
            if (res.extra.code == 0) {
                // 如果type是'send'或者'receive'，过滤掉coin为STONKS的记录
                if (type === 'send' || type === 'receive') {
                    const filteredData =
                        res.data && Array.isArray(res.data)
                            ? res.data.filter((item) => item && item.coin !== 'STONKS')
                            : []
                    setHistory(filteredData)
                } else {
                    setHistory(res.data || [])
                }
            } else {
                showAlert(res.msg || '获取历史记录失败', { type: 'error' })
            }
        } catch (error) {
            console.error('获取历史记录失败', error)
        } finally {
            setLoading(false)
        }
    }

    const handleClose = () => {
        setOpenHistory(false)
    }

    return (
        <View className="flex-1" style={{ paddingTop: insets.top }}>
            <View className="flex-row items-center justify-center w-full h-16 px-4">
                <TouchableOpacity
                    style={{ position: 'absolute', left: 20 }}
                    onPress={() => {
                        navigation.goBack()
                    }}
                >
                    <Icon size={22} className="text-[--color-text]" icon="&#xe672;" />
                </TouchableOpacity>
                <Text className="text-[18px] text-[--color-text] font-bold">{name}</Text>
            </View>
            {history && history.length > 0 ? (
                <FlatList
                    data={history}
                    renderItem={({ item, index }) => (
                        <View
                            key={index}
                            className="flex flex-col gap-[8px] py-[16px] border-b border-[--color-border-line]"
                        >
                            <View className="flex items-center justify-between">
                                <Text className="font-[500] text-[--color-text]">
                                    {Number(item?.amount || 0)
                                        .toFixed(10)
                                        .replace(/\.?0+$/, '') +
                                        ' ' +
                                        item.coin}
                                </Text>
                                <Text
                                    className={`font-[500] text-[12px] ${
                                        type === 'receive' || type === 'transferIn'
                                            ? item.status == 1
                                                ? 'text-[--color-text-up]'
                                                : 'text-[--color-text-down]'
                                            : item.status == 1
                                              ? 'text-[--color-text-up]'
                                              : item.status == 2
                                                ? 'text-[--color-text-down]'
                                                : 'text-[--color-icon-warning]'
                                    }`}
                                >
                                    {type === 'receive' || type === 'transferIn'
                                        ? item.status == 1
                                            ? `${t('notif_autoscale_title_success')}`
                                            : `${t('okd_upload_list_failed')}`
                                        : item.status == 1
                                          ? `${t('notif_autoscale_title_success')}`
                                          : item.status == 2
                                            ? `${t('okd_upload_list_failed')}`
                                            : `${t('stonks_in_progress')}`}
                                </Text>
                            </View>
                            <Text className="text-[12px] text-[--color-icon-subtle]">
                                {item.timestamp
                                    ? getFormatTimeStr(item.timestamp, 'YYYY-MM-DD HH:mm:ss')
                                    : '--'}
                            </Text>
                            {item.address && (
                                <Text className="text-[12px] text-[--color-icon-subtle]">
                                    {item.address}
                                </Text>
                            )}
                        </View>
                    )}
                    keyExtractor={(item, index) => index.toString()}
                    showsVerticalScrollIndicator={false}
                />
            ) : (
                <View className="flex-col items-center justify-center flex-1">
                    <Image
                        source={theme == 'light' ? frameLightPic : frameDarkPic}
                        style={{
                            width: 200,
                            height: 200,
                        }}
                        contentFit="contain"
                    />
                    <Text className="text-[16px] font-medium text-center text-[--color-text]">
                        {t('colisting_list_text_nodata')}
                    </Text>
                </View>
            )}
        </View>
    )
}
export default HistoryPop
