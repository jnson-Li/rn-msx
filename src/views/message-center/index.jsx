import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/core'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { emitter } from '@/utils/bus'
import { getNoticeList, markReadAll } from '@/api/message-center'
import { useToast } from '@/hooks/useToast.jsx'
import { scale } from '@/utils/size-matters'
import { jsTheme } from '@/theme/jstheme'
import { formatRelativeTime } from '@/utils/data'
import AppText from '@/components/AppText'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import LoadFailed from '@/components/LoadFailed'
import { isNetworkFailure } from '@/utils/request-outcome'
import CleanConfirmModal from './components/CleanConfirmModal'
import { Image } from 'expo-image'
import SkeletonLoading from 'expo-skeleton-loading'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'

export default function MessageCenter() {
    const insets = useSafeAreaInsets()
    const navigation = useNavigation()
    const { t, i18n } = useTranslation()
    const toast = useToast()
    const { theme } = useSelector((state) => state.user)
    const [msgTypeList, setMsgTypeList] = useState([])
    const [loading, setLoading] = useState(true)
    const [loadError, setLoadError] = useState(false)
    const [cleanConfirmVisible, setCleanConfirmVisible] = useState(false)
    const [cleanLoading, setCleanLoading] = useState(false)

    useEffect(() => {
        // 触发来源：标题栏右侧的 CleanIcon 按钮（在 router-defintions.js 中定义）
        const handleClean = () => {
            setCleanConfirmVisible(true)
        }
        emitter.on('MESSAGE_CENTER_CLEAN', handleClean)
        return () => emitter.off('MESSAGE_CENTER_CLEAN', handleClean)
    }, [])

    const handleCleanConfirm = async () => {
        if (cleanLoading) return
        setCleanLoading(true)
        try {
            const res = await markReadAll({})
            // 全部已读成功后刷新列表，清除各分类的未读角标
            if (res?.extra?.code === 0) {
                toast.show({ message: t('msg_center_clean_success'), type: 'success' })
                getMessageTypeList()
            }
        } catch (err) {
            console.log(err)
        } finally {
            setCleanLoading(false)
            setCleanConfirmVisible(false)
        }
    }

    const getMessageTypeList = async () => {
        try {
            const res = await getNoticeList({ langKey: i18n.language })
            if (res?.extra?.code === 0) {
                setMsgTypeList(Array.isArray(res.data) ? res.data : [])
                setLoadError(false)
            } else {
                // 服务端已经返回、只是业务码非 0：不是网络问题，按暂无数据展示
                console.warn('消息分类列表返回异常码:', res?.extra?.code, res?.extra?.msg)
                setMsgTypeList([])
                setLoadError(false)
            }
        } catch (err) {
            setMsgTypeList([])
            // 只有请求没打通（断网/超时/服务端 5xx）才翻到加载失败页
            setLoadError(isNetworkFailure(err))
        } finally {
            setLoading(false)
        }
    }

    // 静默刷新未读角标：不切骨架屏、失败也不翻到错误页，避免打断当前列表
    const refreshMessageTypeList = async () => {
        try {
            const res = await getNoticeList({ langKey: i18n.language })
            if (res?.extra?.code === 0 && Array.isArray(res.data)) {
                setMsgTypeList(res.data)
            }
        } catch (err) {
            console.log(err)
        }
    }

    useEffect(() => {
        getMessageTypeList()
    }, [i18n.language])

    // 详情页标记已读后，刷新各分类的未读角标（否则返回本页角标仍是旧值）
    useEffect(() => {
        const handleMessageRead = () => {
            refreshMessageTypeList()
        }
        emitter.on('MESSAGE_CENTER_MESSAGE_READ', handleMessageRead)
        return () => emitter.off('MESSAGE_CENTER_MESSAGE_READ', handleMessageRead)
    }, [i18n.language])

    // 重试时回到骨架屏状态重新请求
    const handleRetry = () => {
        setLoading(true)
        getMessageTypeList()
    }

    if (loading) {
        return (
            <View className="flex-1" style={{ paddingBottom: insets.bottom }}>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
                    <SkeletonLoading
                        key={item}
                        background={jsTheme[theme].colorBackgroundPrimary50}
                        highlight={jsTheme[theme].colorIconWhite}
                    >
                        <View className="flex-row" style={styles.skeletonRow}>
                            <View
                                className="bg-[--color-background-primary100]"
                                style={styles.skeletonAvatar}
                            />
                            <View className="flex-1">
                                <View
                                    className="bg-[--color-background-primary100]"
                                    style={styles.skeletonTitleBar}
                                />
                                <View
                                    className="bg-[--color-background-primary100]"
                                    style={styles.skeletonContentBar}
                                />
                            </View>
                        </View>
                    </SkeletonLoading>
                ))}
            </View>
        )
    }

    if (loadError) {
        return (
            <View className="flex-1" style={{ paddingBottom: insets.bottom }}>
                <LoadFailed onRetry={handleRetry} />
            </View>
        )
    }

    return (
        <View className="flex-1" style={{ paddingBottom: insets.bottom }}>
            {msgTypeList.length === 0 && (
                <View className="flex-1 items-center justify-center">
                    <EmptyDataComponent showEmpty={true} customText={t('common_no_related_data')} />
                </View>
            )}
            {msgTypeList.map((item, index) => (
                <Pressable
                    className="flex-row items-center"
                    style={styles.msgItem}
                    key={index}
                    onPress={() =>
                        navigation.navigate('ClassifyMessageList', {
                            classKey: item.classKey,
                            title: item.statMsgCatNames[0]?.content,
                            unreadCount: item.unreadCount,
                        })
                    }
                >
                    <View
                        className="bg-[--color-background-primary80] items-center justify-center"
                        style={styles.msgLogoContent}
                    >
                        <Image
                            source={theme === 'light' ? item.logoImageURL : item.logoImageURLDark}
                            style={styles.msgLogo}
                        />
                    </View>
                    <View className="flex-1">
                        <AppText
                            className="font-medium text-[--color-text]"
                            style={styles.msgTypeName}
                        >
                            {item.statMsgCatNames[0]?.content}
                        </AppText>
                        <AppText
                            className="text-[--color-text-weak]"
                            style={styles.latestMsg}
                            numberOfLines={1}
                        >
                            {item.latestMsg?.actualSmallTitle}
                        </AppText>
                    </View>
                    <View className="items-end" style={styles.msgDetail}>
                        {item.unreadCount > 0 && (
                            <View
                                className="bg-[--color-text-error]"
                                style={styles.unreadMsgContent}
                            >
                                <AppText className="text-[--color-text-white]">
                                    {item.unreadCount > 99 ? '99+' : item.unreadCount}
                                </AppText>
                            </View>
                        )}
                        <AppText className="text-[--color-text-subtle] mt-auto">
                            {formatRelativeTime(item.latestMsg?.ctime, t)}
                        </AppText>
                    </View>
                </Pressable>
            ))}
            <CleanConfirmModal
                visible={cleanConfirmVisible}
                loading={cleanLoading}
                onClose={() => setCleanConfirmVisible(false)}
                onConfirm={handleCleanConfirm}
            />
        </View>
    )
}

const styles = StyleSheet.create({
    msgItem: {
        padding: scale(20),
    },
    // 骨架屏尺寸按 Figma 设计稿（390pt 宽）：行高 77，头像 44 圆形，标题条 136x21，内容条通栏 x19
    skeletonRow: {
        paddingHorizontal: scale(16),
        paddingVertical: scale(16),
    },
    skeletonAvatar: {
        width: scale(44),
        height: scale(44),
        borderRadius: scale(22),
        marginRight: scale(12),
    },
    skeletonTitleBar: {
        width: scale(136),
        height: scale(21),
        borderRadius: scale(4),
    },
    skeletonContentBar: {
        height: scale(19),
        borderRadius: scale(4),
        marginTop: scale(5),
    },
    msgTypeName: {
        fontSize: scale(16),
    },
    unreadMsgContent: {
        paddingHorizontal: scale(4),
        borderRadius: scale(8),
    },
    msgLogoContent: {
        width: scale(36),
        height: scale(36),
        borderRadius: scale(9),
        marginRight: scale(12),
    },
    msgLogo: {
        width: scale(22),
        height: scale(22),
    },
    msgDetail: {
        marginLeft: scale(20),
        height: scale(44),
    },
    latestMsg: {
        fontSize: scale(14),
        marginTop: scale(4),
    },
})
