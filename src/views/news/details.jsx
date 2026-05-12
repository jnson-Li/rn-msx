import { getMointArticleDetail } from '@/api/news.js'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { useEffect, useState, useRef } from 'react'
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import SkeletonLoading from 'expo-skeleton-loading'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSelector } from 'react-redux'
import RenderHTML from 'react-native-render-html'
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
        paddingTop: proportionalVerticalScale(16),
    },
    skeletonColumn: {
        width: '100%',
        height: '100%',
        gap: proportionalVerticalScale(8),
    },
    skeletonTitleRow: {
        width: '100%',
        height: proportionalVerticalScale(32),
    },
    skeletonMetaRow: {
        width: proportionalScale(160),
        height: proportionalVerticalScale(16),
        marginTop: proportionalVerticalScale(32),
        alignSelf: 'flex-start',
    },
    skeletonContentRow: {
        width: '100%',
        height: proportionalVerticalScale(24),
    },
    skeletonContentRowFirst: {
        marginTop: proportionalVerticalScale(32),
    },
    skeletonContentRowSpacing: {
        marginTop: proportionalVerticalScale(8),
    },
    title: {
        fontSize: proportionalFontScale(20),
        lineHeight: proportionalFontScale(28),
    },
    publishTime: {
        marginTop: proportionalVerticalScale(24),
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(20),
    },
    summary: {
        marginVertical: proportionalVerticalScale(40),
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(24),
    },
    htmlParagraph: {
        lineHeight: proportionalVerticalScale(24),
        fontSize: proportionalFontScale(16),
    },
    htmlHeading: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(24),
        marginTop: proportionalVerticalScale(20),
        marginBottom: proportionalVerticalScale(12),
    },
    htmlHeadingLarge: {
        fontSize: proportionalFontScale(18),
        lineHeight: proportionalVerticalScale(28),
        marginTop: proportionalVerticalScale(24),
        marginBottom: proportionalVerticalScale(12),
    },
    htmlList: {
        lineHeight: proportionalVerticalScale(24),
        fontSize: proportionalFontScale(16),
        marginBottom: proportionalVerticalScale(8),
    },
})

const NewsDetails = ({ route }) => {
    const newsDetailsRef = useRef({})
    const [newsDetails, setNewsDetails] = useState({})
    const [loading, setLoading] = useState(true)
    const { t, i18n } = useTranslation()
    const { id } = route?.params
    const { width } = useWindowDimensions()
    const theme = useSelector((state) => state.user.theme)
    const insets = useSafeAreaInsets()
    const htmlTextColor = theme === 'dark' ? '#fafafa' : '#111111'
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

    const normalizeNewsContentHtml = (html) => {
        const decodedHtml = decodeHtml(html)

        return STOCK_ICON_REPLACE_DOMAINS.reduce(
            (normalizedHtml, domain) =>
                normalizedHtml.split(domain).join(STOCK_ICON_REPLACE_DOMAIN_TO),
            decodedHtml,
        )
    }

    const getNewsDetails = async (channelType = 10001) => {
        setLoading(true)

        //10001 其他，10002 推特， 10003 脸书 10004 TG 10005 instagrame 10006 微信 10007 whatsapp
        try {
            const res = await getMointArticleDetail({
                id: Number(id),
                link_type: channelType,
            })
            console.log('[ 新闻详情 ] >', res.data.abstract?.[0]?.content)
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
        <View style={[styles.container, { paddingBottom: insets.bottom }]}>
            {loading ? (
                <SkeletonLoading
                    background={theme === 'light' ? '#d9d9d9' : '#555555'}
                    highlight={theme === 'light' ? '#ffffff' : '#666666'}
                >
                    <View style={styles.skeletonColumn}>
                        <View
                            className="bg-[--color-background-primary100] rounded"
                            style={styles.skeletonTitleRow}
                        ></View>
                        <View
                            className="bg-[--color-background-primary100] rounded"
                            style={styles.skeletonTitleRow}
                        ></View>
                        <View
                            className="bg-[--color-background-primary100] rounded"
                            style={styles.skeletonTitleRow}
                        ></View>
                        <View
                            className="bg-[--color-background-primary100] rounded"
                            style={styles.skeletonMetaRow}
                        ></View>
                        <View
                            className="bg-[--color-background-primary100] rounded"
                            style={[styles.skeletonContentRow, styles.skeletonContentRowFirst]}
                        ></View>
                        {Array.from({ length: 14 }).map((_, index) => (
                            <View
                                key={index}
                                className="bg-[--color-background-primary100] rounded"
                                style={[
                                    styles.skeletonContentRow,
                                    styles.skeletonContentRowSpacing,
                                ]}
                            ></View>
                        ))}
                    </View>
                </SkeletonLoading>
            ) : (
                <ScrollView showsVerticalScrollIndicator={false}>
                    <AppText
                        className="text-[--color-text] font-medium"
                        fontFamily="medium"
                        style={styles.title}
                    >
                        {newsDetails?.title?.[0]?.content ?? ''}
                    </AppText>
                    <AppText
                        className="text-[--color-text-weak]"
                        fontFamily="regular"
                        useFontForAllLanguages
                        style={styles.publishTime}
                    >
                        {formatArticleTime(newsDetails?.ctime)}
                    </AppText>
                    <AppText
                        className="text-[--color-text]"
                        fontFamily="regular"
                        style={styles.summary}
                    >
                        {t('stonks_summary')}: {newsDetails?.abstract?.[0]?.content ?? ''}
                    </AppText>
                    <RenderHTML
                        contentWidth={width}
                        source={{
                            html: normalizeNewsContentHtml(
                                newsDetails?.content?.[0]?.content ?? '',
                            ),
                        }}
                        baseStyle={{ color: htmlTextColor }}
                        tagsStyles={{
                            p: {
                                color: htmlTextColor,
                                ...styles.htmlParagraph,
                            },
                            li: {
                                color: htmlTextColor,
                                ...styles.htmlList,
                            },
                            ul: {
                                color: htmlTextColor,
                                ...styles.htmlList,
                            },
                            ol: {
                                color: htmlTextColor,
                                ...styles.htmlList,
                            },
                            h1: {
                                color: htmlTextColor,
                                ...styles.htmlHeadingLarge,
                            },
                            h2: {
                                color: htmlTextColor,
                                ...styles.htmlHeadingLarge,
                            },
                            h3: {
                                color: htmlTextColor,
                                ...styles.htmlHeading,
                            },
                            h6: {
                                color: htmlTextColor,
                                ...styles.htmlHeading,
                            },
                            h5: {
                                color: htmlTextColor,
                                ...styles.htmlHeading,
                            },
                            h4: {
                                color: htmlTextColor,
                                ...styles.htmlHeading,
                            },
                        }}
                    />
                </ScrollView>
            )}
        </View>
    )
}
export default NewsDetails
