import dayjs from 'dayjs'
import { getMointClassifyPosition } from '@/api/news.js'
import { useTranslation } from 'react-i18next'
import { useEffect, useState, useRef, useMemo, useCallback } from 'react'
import { View, TouchableOpacity, ScrollView, Platform, FlatList, StyleSheet } from 'react-native'
import { HStack, VStack } from '@/components/ui'
import Icon from '@/components/Icon'
import { Image } from 'expo-image'
import { useNavigation } from '@react-navigation/core'
import SkeletonLoading from 'expo-skeleton-loading'
import { useSelector, useDispatch } from 'react-redux'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import AppText from '@/components/AppText'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const STOCK_ICON_REPLACE_DOMAINS = ['https://mystonks.org']
const STOCK_ICON_REPLACE_DOMAIN_TO = 'https://app1.fluxarazenqiopulseva.mobi'

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: proportionalScale(16),
    },
    loadingList: {
        flex: 1,
    },
    skeletonRow: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        width: '100%',
        height: proportionalVerticalScale(160),
        gap: proportionalScale(8),
    },
    skeletonImage: {
        width: proportionalScale(96),
        height: proportionalScale(96),
        borderRadius: proportionalScale(4),
    },
    skeletonContent: {
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        gap: proportionalVerticalScale(8),
    },
    skeletonLine: {
        width: '100%',
        height: proportionalVerticalScale(24),
        borderRadius: proportionalScale(4),
    },
    section: {
        gap: proportionalVerticalScale(24),
        paddingBottom: proportionalVerticalScale(16),
    },
    sectionTitle: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
    },
    articleButton: {
        flexDirection: 'row',
        width: '100%',
        gap: proportionalScale(16),
        paddingBottom: proportionalVerticalScale(24),
    },
    articleImage: {
        width: proportionalScale(104),
        height: proportionalScale(104),
        borderRadius: proportionalScale(10),
    },
    articleTitle: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
    },
    articleAbstract: {
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalFontScale(16),
        height: proportionalFontScale(16) * 2,
    },
    articleTime: {
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalFontScale(16),
    },
})

const News = () => {
    const { i18n, t } = useTranslation()
    const insets = useSafeAreaInsets()

    const [newsArticles, setNewsArticles] = useState([])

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
    }, [i18n.language])

    const handleDetails = (id) => {
        navigation.navigate('NewsDetails', { id: id })
    }

    const normalizeCoverImageUrl = (url) => {
        if (typeof url !== 'string') return url

        const matchedDomain = STOCK_ICON_REPLACE_DOMAINS.find((domain) => url.startsWith(domain))

        return matchedDomain
            ? `${STOCK_ICON_REPLACE_DOMAIN_TO}${url.slice(matchedDomain.length)}`
            : url
    }

    return (
        <View
            style={[
                styles.container,
                { paddingBottom: insets.bottom + proportionalVerticalScale(16) },
            ]}
        >
            {loading ? (
                <FlatList
                    data={[1, 2, 3, 4, 5, 6, 7, 8]}
                    style={styles.loadingList}
                    renderItem={({ item, index }) => (
                        <SkeletonLoading
                            background={theme === 'light' ? '#d9d9d9' : '#555555'}
                            highlight={theme === 'light' ? '#ffffff' : '#666666'}
                        >
                            <View style={styles.skeletonRow}>
                                <View
                                    className="bg-[--color-background-primary100]"
                                    style={styles.skeletonImage}
                                />
                                <View style={styles.skeletonContent}>
                                    <View
                                        className="bg-[--color-background-primary100]"
                                        style={styles.skeletonLine}
                                    />
                                    <View
                                        className="bg-[--color-background-primary100]"
                                        style={styles.skeletonLine}
                                    />
                                    <View
                                        className="bg-[--color-background-primary100]"
                                        style={styles.skeletonLine}
                                    />
                                </View>
                            </View>
                        </SkeletonLoading>
                    )}
                    keyExtractor={(item, index) => index.toString()}
                    showsVerticalScrollIndicator={false}
                />
            ) : (
                <ScrollView showsVerticalScrollIndicator={false}>
                    {newsArticles.map((item, index) => {
                        return (
                            <VStack key={index} style={styles.section}>
                                <HStack className="">
                                    <AppText
                                        className="text-[--color-text] font-medium"
                                        style={styles.sectionTitle}
                                        fontFamily="medium"
                                    >
                                        {item?.langs[0]?.content}
                                    </AppText>
                                </HStack>
                                {item?.article_list.map((items, index) => {
                                    return (
                                        <TouchableOpacity
                                            key={index}
                                            style={styles.articleButton}
                                            onPress={() => handleDetails(items?.article_id)}
                                        >
                                            <Image
                                                source={normalizeCoverImageUrl(
                                                    items?.h5_cover_img_url,
                                                )}
                                                style={styles.articleImage}
                                                contentFit="cover"
                                            />
                                            <VStack className="justify-between flex-1">
                                                <AppText
                                                    className="text-[--color-text] font-medium"
                                                    style={styles.articleTitle}
                                                    numberOfLines={1}
                                                    ellipsizeMode="tail"
                                                    fontFamily="medium"
                                                >
                                                    {items?.title}
                                                </AppText>

                                                <AppText
                                                    className="text-[--color-text-weak]"
                                                    style={styles.articleAbstract}
                                                    numberOfLines={2}
                                                    ellipsizeMode="tail"
                                                    fontFamily="regular"
                                                >
                                                    {items?.abstract}
                                                </AppText>

                                                <AppText
                                                    className="text-[--color-text-subtle]"
                                                    style={styles.articleTime}
                                                    fontFamily="regular"
                                                    useFontForAllLanguages
                                                >
                                                    {formatArticleTime(items?.ctime)}
                                                </AppText>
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
