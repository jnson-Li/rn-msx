import { getMointArticleDetail } from '@/api/news.js'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { useEffect, useState } from 'react'
import { Image, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import SkeletonLoading from 'expo-skeleton-loading'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSelector } from 'react-redux'
import RenderHTML, { useIMGElementProps } from 'react-native-render-html'
import AppText from '@/components/AppText'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import { createArticleRenderHtmlProps } from '@/utils/renderHtmlStyles'

const STOCK_ICON_REPLACE_DOMAINS = ['https://mystonks.org']
const STOCK_ICON_REPLACE_DOMAIN_TO = 'https://app1.fluxarazenqiopulseva.mobi'
const CONTENT_HORIZONTAL_PADDING = proportionalScale(16)

const ArticleImgRenderer = (props) => {
    const imgProps = useIMGElementProps(props)
    const imageWidth = imgProps.contentWidth
    const [imageHeight, setImageHeight] = useState(imageWidth)

    useEffect(() => {
        const uri = imgProps.source?.uri
        if (!uri || !imageWidth) return

        Image.getSize(uri, (width, naturalHeight) => {
            if (width > 0 && naturalHeight > 0) {
                setImageHeight((naturalHeight / width) * imageWidth)
            }
        })
    }, [imgProps.source?.uri, imageWidth])

    if (!imgProps.source?.uri) return null

    return (
        <Image
            source={imgProps.source}
            resizeMode="contain"
            style={[imgProps.style, { width: imageWidth, height: imageHeight }]}
        />
    )
}

const articleRenderers = {
    img: ArticleImgRenderer,
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: CONTENT_HORIZONTAL_PADDING,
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
})

const NewsDetails = ({ route }) => {
    const [newsDetails, setNewsDetails] = useState({})
    const [loading, setLoading] = useState(true)
    const { t, i18n } = useTranslation()
    const { id } = route?.params
    const { width } = useWindowDimensions()
    const contentWidth = Math.max(width - CONTENT_HORIZONTAL_PADDING * 2, 0)
    const theme = useSelector((state) => state.user.theme)
    const insets = useSafeAreaInsets()
    const htmlTextColor = theme === 'dark' ? '#fafafa' : '#111111'
    const articleHtmlProps = createArticleRenderHtmlProps({
        textColor: htmlTextColor,
        weakTextColor: theme === 'dark' ? 'rgba(250, 250, 250, 0.72)' : '#666666',
        linkColor: '#4a99e9',
        borderColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.12)' : '#f2f2f2',
        surfaceColor: theme === 'dark' ? '#333333' : '#f2f2f2',
    })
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
                        contentWidth={contentWidth}
                        source={{
                            html: normalizeNewsContentHtml(
                                newsDetails?.content?.[0]?.content ?? '',
                            ),
                        }}
                        renderers={articleRenderers}
                        {...articleHtmlProps}
                    />
                </ScrollView>
            )}
        </View>
    )
}
export default NewsDetails
