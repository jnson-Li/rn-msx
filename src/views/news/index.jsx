import dayjs from 'dayjs'
import {
    getMointClassifyPage,
    getMointClassifyPosition,
    mPointBannerPage,
    mPointSelectedArticle,
    mPointClassifyArticles,
    mPointHomeMarketClassify,
    mPointClassifyMarketClassifyPage,
} from '@/api/news.js'
import { useTranslation } from 'react-i18next'
import { useEffect, useState, useRef, useMemo, useCallback } from 'react'
import { Text, View, TouchableOpacity, ScrollView, Platform, FlatList } from 'react-native'
import { HStack, VStack } from '@/components/ui'
import Icon from '@/components/Icon'
import { Image } from 'expo-image'
import { useNavigation } from '@react-navigation/core'
import SkeletonLoading from 'expo-skeleton-loading'
import { useSelector, useDispatch } from 'react-redux'

const News = () => {
    const { i18n, t } = useTranslation()
    const [secondaryPage, setSecondaryPage] = useState(0)
    const [secondaryPageList, setSecondaryPageList] = useState([])
    const [newsArticles, setNewsArticles] = useState([])
    const [newsArticles2, setNewsArticles2] = useState([])
    const [bannerList, setBannerList] = useState([])
    const [selectedArticleList, setSelectedArticleList] = useState([])
    const [selectedPage, setSelectedPage] = useState(1) // 精选文章页码，从1开始
    const [totalPages, setTotalPages] = useState(1) // 总页数
    const [currentPageData, setCurrentPageData] = useState([]) // 当前页数据
    const [homeMarketClassify, setHomeMarketClassify] = useState(null)
    const navigation = useNavigation()
    const [loading, setLoading] = useState(true)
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

    // 翻页处理函数
    const handlePrevPage = () => {
        if (selectedPage > 1) {
            setSelectedPage(selectedPage - 1)
        }
    }

    const handleNextPage = () => {
        if (selectedPage < totalPages) {
            setSelectedPage(selectedPage + 1)
        }
    }

    const getBannerList = async () => {
        // 获取banner列表
        const res = await mPointBannerPage({
            position: '1',
            size: 5,
        })
        if (res.code == 0) {
            setBannerList(res.data.list || [])
        }
    }
    const getSelectedArticleList = async () => {
        // 获取精选文章列表
        const res = await mPointSelectedArticle({
            size: 12,
        })
        if (res.code == 0) {
            const list = res.data.list || []
            // 转换数据格式以匹配 JSX 中使用的字段
            const formattedList = list.map((item) => ({
                id: item.id,
                image:
                    item.handpick_img_url ||
                    item.cover_url ||
                    'https://via.placeholder.com/152x216',
                title: item.title || '',
                description: item.abstract || '',
                tags: item.tags ? item.tags.map((tag) => tag.content || tag) : [],
                ctime: formatArticleTime(item?.ctime),
            }))
            setSelectedArticleList(formattedList)
        }
    }

    const getNewsArticles = async () => {
        setLoading(true)
        try {
            // 获取新闻文章列表
            const res = await getMointClassifyPosition({
                place_type: 1, // 位置
                article_size: 3, // 文章数量
            })
            console.log('[ 新闻数据 ] >', res.data.list[0])
            if (res.extra.code == 0 && res.data.list) {
                setNewsArticles(res.data.list)
            }
        } catch (error) {
            console.error('Error fetching news articles:', error)
        } finally {
            setLoading(false)
        }
    }
    useEffect(() => {
        getNewsArticles()
        // getBannerList()
        // getSelectedArticleList()
        // getHomeMarketClassify()
    }, [i18n.language])
    const getHomeMarketClassify = async () => {
        const res = await mPointHomeMarketClassify({
            class_key: 'm-point-market',
            size: 5,
        })
        if (res.code == 0) {
            setHomeMarketClassify(res.data.list)
        }
    }
    const handleDetails = (id) => {
        navigation.navigate('NewsDetails', { id: id })
    }

    return (
        <View
            style={{
                flex: 1,
                padding: 16,
            }}
        >
            {loading ? (
                <FlatList
                    data={[1, 2, 3, 4, 5, 6, 7, 8]}
                    style={{
                        flex: 1,
                    }}
                    renderItem={({ item, index }) => (
                        <SkeletonLoading
                            background={theme === 'light' ? '#d9d9d9' : '#555555'}
                            highlight={theme === 'light' ? '#ffffff' : '#666666'}
                        >
                            <View className="flex-row items-center flex-1 w-full h-40 gap-2">
                                <View className="w-24 h-24 bg-[--color-background-primary100] rounded"></View>
                                <View className="flex-col items-center justify-center w-full gap-2">
                                    <View className="w-full h-6 bg-[--color-background-primary100] rounded"></View>
                                    <View className="w-full h-6 bg-[--color-background-primary100] rounded"></View>
                                    <View className="w-full h-6 bg-[--color-background-primary100] rounded"></View>
                                </View>
                            </View>
                        </SkeletonLoading>
                    )}
                    keyExtractor={(item, index) => index.toString()}
                    showsVerticalScrollIndicator={false}
                />
            ) : (
                <ScrollView>
                    {newsArticles.map((item, index) => {
                        return (
                            <VStack key={index} className="gap-6 mt-6">
                                <HStack className="my-4">
                                    <Text className="text-[--color-text] text-[20px] font-medium">
                                        {item?.langs[0]?.content}
                                    </Text>
                                    {/* <Icon
                                        size={30}
                                        className="text-[--color-text-weak]"
                                        icon="&#xe657;"
                                    /> */}
                                </HStack>
                                {item?.article_list.map((items, index) => {
                                    return (
                                        <TouchableOpacity
                                            key={index}
                                            className="flex-row w-full gap-4"
                                            onPress={() => handleDetails(items?.article_id)}
                                        >
                                            <Image
                                                source={items?.h5_cover_img_url}
                                                style={{
                                                    width: 88,
                                                    height: 88,
                                                    borderRadius: 10,
                                                }}
                                                contentFit="cover"
                                            />
                                            <VStack className="flex-1">
                                                <Text
                                                    className="text-[--color-text]"
                                                    numberOfLines={1}
                                                    ellipsizeMode="tail"
                                                >
                                                    {items?.title}
                                                </Text>

                                                <Text
                                                    className="text-[--color-text-weak] text-[12px]"
                                                    numberOfLines={3}
                                                    ellipsizeMode="tail"
                                                    style={{
                                                        lineHeight: 16,
                                                        height: 16 * 3,
                                                    }}
                                                >
                                                    {items?.abstract}
                                                </Text>

                                                <Text className="text-[--color-text-weak] text-[12px]">
                                                    {formatArticleTime(items?.ctime)}
                                                </Text>
                                            </VStack>
                                        </TouchableOpacity>
                                    )
                                })}
                            </VStack>
                        )
                    })}
                </ScrollView>
            )}
        </View>
    )
}

export default News
