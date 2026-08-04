import { getMointArticleDetail } from '@/api/news.js'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { useEffect, useState } from 'react'
import { Image, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import SkeletonLoading from 'expo-skeleton-loading'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSelector } from 'react-redux'
import { useNavigation } from '@react-navigation/native'
import RenderHTML, { useIMGElementProps } from 'react-native-render-html'
import AppText from '@/components/AppText'
import ArticleTable from '@/components/ArticleTable'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import { createArticleRenderHtmlProps } from '@/utils/renderHtmlStyles'
import { navigateToStonks100Chart } from '@/utils/rwaSpotChartNav'
import { buildContractDetailsRouteParams } from '@/features/trade/shared/utils/contractDetailsRoute'
import { openBannerLink } from '@/utils/bannerLink'

const STOCK_ICON_REPLACE_DOMAINS = ['https://testv2.test9529.xyz', 'https://mystonks.org']
const STOCK_ICON_REPLACE_DOMAIN_TO = 'https://app1.fdahuiugga2da9cc.com'
const INTERNAL_STOCK_DETAILS_HOSTS = new Set(['msx.com', 'www.msx.com', 'x.msx.com'])
const CONTENT_HORIZONTAL_PADDING = proportionalScale(16)

// 正文里的自家链接（如 https://msx.com/trade/rwa/spot/NVDA）应在 App 内跳转对应行情页，
// 而不是走 RenderHTML 默认的 Linking.openURL 打开系统浏览器。
const extractInternalRoute = (href) => {
    if (!href) return null

    try {
        const url = new URL(href)
        if (!INTERNAL_STOCK_DETAILS_HOSTS.has(url.hostname)) return null

        // 现货：/trade/rwa/spot/NVDA 或 /stock-details/NVDA
        const spotMatch = url.pathname.match(/^\/(?:trade\/rwa\/spot|stock-details)\/([^/?#]+)/i)
        if (spotMatch?.[1]) {
            return { type: 'spot', symbol: decodeURIComponent(spotMatch[1]).trim() }
        }

        // 合约：/trade/rwa/contract/NVDA 或 /contract-trading/NVDA
        const contractMatch = url.pathname.match(
            /^\/(?:trade\/rwa\/contract|contract-trading)\/([^/?#]+)/i,
        )
        if (contractMatch?.[1]) {
            return { type: 'contract', symbol: decodeURIComponent(contractMatch[1]).trim() }
        }
    } catch {
        return null
    }

    return null
}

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
    table: ArticleTable,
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
    const navigation = useNavigation()
    const htmlTextColor = theme === 'dark' ? '#fafafa' : '#111111'
    const { tableProps, ...articleHtmlProps } = createArticleRenderHtmlProps({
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

    const handleNewsLinkPress = async (_, href) => {
        const routeInfo = extractInternalRoute(href)
        if (routeInfo?.symbol) {
            if (routeInfo.type === 'spot') {
                navigateToStonks100Chart(navigation, { symbol: routeInfo.symbol })
                return
            }

            if (routeInfo.type === 'contract') {
                navigation.navigate('ContractDetails', buildContractDetailsRouteParams(routeInfo))
                return
            }

            return
        }

        // 其余链接走 App 内 WebView（内部/外部），不再打开系统浏览器
        try {
            await openBannerLink({
                linkUrl: href,
                navigation,
                title: newsDetails?.title?.[0]?.content ?? '',
            })
        } catch (error) {
            console.error('Failed to open news link:', error)
        }
    }

    const getNewsDetails = async (channelType = 10001) => {
        setLoading(true)

        //10001 其他，10002 推特， 10003 脸书 10004 TG 10005 instagrame 10006 微信 10007 whatsapp
        try {
            const res = await getMointArticleDetail({
                id: Number(id),
                link_type: channelType,
            })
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
                        renderersProps={{
                            a: {
                                onPress: handleNewsLinkPress,
                            },
                            table: tableProps,
                        }}
                        {...articleHtmlProps}
                    />
                </ScrollView>
            )}
        </View>
    )
}
export default NewsDetails
