import { getMointArticleDetail, getMointArticleRelated } from '@/api/news.js'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { useEffect, useState, useRef, useMemo, useCallback } from 'react'
import {
    Text,
    View,
    TouchableOpacity,
    ScrollView,
    FlatList,
    useWindowDimensions,
} from 'react-native'
import SkeletonLoading from 'expo-skeleton-loading'
import Icon from '@/components/Icon'
import { useSelector, useDispatch } from 'react-redux'
import RenderHTML from 'react-native-render-html'
const NewsDetails = ({ route }) => {
    const newsDetailsRef = useRef({})
    const [articleRelated, setArticleRelated] = useState([])
    const [newsDetails, setNewsDetails] = useState({})
    const [loading, setLoading] = useState(true)
    const [relatedLoading, setRelatedLoading] = useState(true)
    const { t, i18n } = useTranslation()
    const { id } = route?.params
    const { width } = useWindowDimensions()
    const theme = useSelector((state) => state.user.theme)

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
    const getArticleRelated = async () => {
        try {
            let tagKeys = newsDetailsRef.current.tag_contents?.map((item) => {
                return item.tag_key
            })
            const res = await getMointArticleRelated({
                id: Number(id),
                tag_keys: tagKeys || [],
                size: 10,
            })
            if (res.code == 0) {
                setArticleRelated(res.data.articles || [])
            }
        } catch (error) {
            console.error('获取相关文章失败:', error)
        } finally {
            setRelatedLoading(false)
        }
    }

    useEffect(() => {
        getNewsDetails()
    }, [id, i18n.language])
    return (
        <View
            style={{
                flex: 1,
                padding: 16,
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
                    <Text className="text-[--color-text] text-[20px] font-medium">
                        {newsDetails?.title?.[0]?.content ?? ''}
                    </Text>
                    <Text className="text-[--color-text-weak] mt-6 text-[14px]">
                        {formatArticleTime(newsDetails?.ctime)}
                    </Text>
                    <Text className="text-[--color-text] text-[16px] my-10">
                        {t('stonks_summary')}: {newsDetails?.abstract?.[0]?.content ?? ''}
                    </Text>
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
