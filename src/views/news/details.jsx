import { getMointArticleDetail, getMointArticleRelated } from '@/api/news.js'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { useEffect, useState, useRef, useMemo, useCallback } from 'react'
import {
    View,
    TouchableOpacity,
    ScrollView,
    FlatList,
    useWindowDimensions,
} from 'react-native'
import SkeletonLoading from 'expo-skeleton-loading'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSelector, useDispatch } from 'react-redux'
import RenderHTML from 'react-native-render-html'
import AppText from '@/components/AppText'
const NewsDetails = ({ route }) => {
    const newsDetailsRef = useRef({})
    const [newsDetails, setNewsDetails] = useState({})
    const [loading, setLoading] = useState(true)
    const { t, i18n } = useTranslation()
    const { id } = route?.params
    const { width } = useWindowDimensions()
    const theme = useSelector((state) => state.user.theme)
    const insets = useSafeAreaInsets()
    // 时间格式化函数
    const formatArticleTime = (timestamp) => {
        if (!timestamp) return ''

        const now = dayjs()
        const publishTime = dayjs(timestamp)
        const hoursDiff = now.diff(publishTime, 'hour')

        // 未超过24小时，显示"xx小时前发布"
        if (hoursDiff < 24) {
            if (hoursDiff === 0) {
                return t('stonks_mypoint_just_now')
            }
            return `${hoursDiff}${t('stonks_mypoint_hours_ago')}`
        }

        // 超过24小时，显示完整日期时间
        return publishTime.format('YYYY-MM-DD HH:mm')
    }

    function decodeHtml(html) {
        return html
            .replace(/\\u003c/g, '<')
            .replace(/\\u003e/g, '>')
            .replace(/\\u0026/g, '&')
    }

    const getNewsDetails = async (channelType = 10001) => {
        setLoading(true)

        //10001 其他，10002 推特， 10003 脸书 10004 TG 10005 instagrame 10006 微信 10007 whatsapp
        try {
            const res = await getMointArticleDetail({
                id: Number(id),
                link_type: channelType,
            })
            console.log('[ 新闻详情 ] >', res)
            if (res.extra.code == 0) {
                newsDetailsRef.current = res.data
                // getArticleRelated()
                setNewsDetails(res.data)
            }
        } catch (error) {
            console.error('获取新闻详情失败:', error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        getNewsDetails()
    }, [id, i18n.language])
    return (
        <View
            style={{
                flex: 1,
                paddingHorizontal: 16,
                paddingTop: 16,
                paddingBottom: insets.bottom,
            }}
        >
            {loading ? (
                <SkeletonLoading
                    background={theme === 'light' ? '#d9d9d9' : '#555555'}
                    highlight={theme === 'light' ? '#ffffff' : '#666666'}
                >
                    <View className="flex-col w-full h-full gap-2">
                        <View className="w-full h-8 bg-[--color-background-primary100] rounded"></View>
                        <View className="w-full h-8 bg-[--color-background-primary100] rounded"></View>
                        <View className="w-full h-8 bg-[--color-background-primary100] rounded"></View>
                        <View
                            className="w-40 mt-8 h-4 bg-[--color-background-primary100] rounded"
                            style={{ alignSelf: 'flex-start' }}
                        ></View>
                        <View className="w-full mt-8 h-6 bg-[--color-background-primary100] rounded"></View>
                        <View className="w-full mt-2 h-6 bg-[--color-background-primary100] rounded"></View>
                        <View className="w-full mt-2 h-6 bg-[--color-background-primary100] rounded"></View>
                        <View className="w-full mt-2 h-6 bg-[--color-background-primary100] rounded"></View>
                        <View className="w-full mt-2 h-6 bg-[--color-background-primary100] rounded"></View>
                        <View className="w-full mt-2 h-6 bg-[--color-background-primary100] rounded"></View>
                        <View className="w-full mt-2 h-6 bg-[--color-background-primary100] rounded"></View>
                        <View className="w-full mt-2 h-6 bg-[--color-background-primary100] rounded"></View>
                        <View className="w-full mt-2 h-6 bg-[--color-background-primary100] rounded"></View>
                        <View className="w-full mt-2 h-6 bg-[--color-background-primary100] rounded"></View>
                        <View className="w-full mt-2 h-6 bg-[--color-background-primary100] rounded"></View>
                        <View className="w-full mt-2 h-6 bg-[--color-background-primary100] rounded"></View>
                        <View className="w-full mt-2 h-6 bg-[--color-background-primary100] rounded"></View>
                        <View className="w-full mt-2 h-6 bg-[--color-background-primary100] rounded"></View>
                        <View className="w-full mt-2 h-6 bg-[--color-background-primary100] rounded"></View>
                    </View>
                </SkeletonLoading>
            ) : (
                <ScrollView>
                    <AppText
                        className="text-[--color-text] text-[20px] font-medium"
                        fontFamily="medium"
                    >
                        {newsDetails?.title?.[0]?.content ?? ''}
                    </AppText>
                    <AppText
                        className="text-[--color-text-weak] mt-6 text-[14px]"
                        fontFamily="regular"
                    >
                        {formatArticleTime(newsDetails?.ctime)}
                    </AppText>
                    <AppText
                        className="text-[--color-text] text-[16px] my-10"
                        fontFamily="regular"
                    >
                        {t('stonks_summary')}: {newsDetails?.abstract?.[0]?.content ?? ''}
                    </AppText>
                    <RenderHTML
                        contentWidth={width}
                        source={{ html: decodeHtml(newsDetails?.content?.[0]?.content ?? '') }}
                        tagsStyles={{
                            p: {
                                color: theme == 'dark' ? '#fff' : '#000',
                            },

                            h6: {
                                color: theme == 'dark' ? '#fff' : '#000',
                            },

                            h5: {
                                color: theme == 'dark' ? '#fff' : '#000',
                            },

                            h4: {
                                color: theme == 'dark' ? '#fff' : '#000',
                            },
                        }}
                    />
                </ScrollView>
            )}
        </View>
    )
}
export default NewsDetails
