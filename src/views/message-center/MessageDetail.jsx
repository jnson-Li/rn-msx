import {
    getArticlDetail,
    getMessageDetail,
    markNoticeClick,
    markReadAll,
} from '@/api/message-center'
import { useTranslation } from 'react-i18next'
import { useEffect, useLayoutEffect, useState } from 'react'
import { Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import SkeletonLoading from 'expo-skeleton-loading'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSelector } from 'react-redux'
import { useNavigation } from '@react-navigation/native'
import RenderHTML, { useIMGElementProps } from 'react-native-render-html'
import AppText from '@/components/AppText'
import ArticleTable from '@/components/ArticleTable'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import LoadFailed from '@/components/LoadFailed'
import { ArrowRightIcon } from '@/assets/icon'
import { isNetworkFailure } from '@/utils/request-outcome'
import { formatRelativeTime } from '@/utils/data'
import { scale } from '@/utils/size-matters'
import { createArticleRenderHtmlProps } from '@/utils/renderHtmlStyles'
import { navigateToStonks100Chart } from '@/utils/rwaSpotChartNav'
import { buildContractDetailsRouteParams } from '@/features/trade/shared/utils/contractDetailsRoute'
import { openBannerLink } from '@/utils/bannerLink'
import { resolveMsxWebLink } from '@/utils/msxWebLink'
import { emitter } from '@/utils/bus'

const STOCK_ICON_REPLACE_DOMAINS = ['https://mystonks.org']
const STOCK_ICON_REPLACE_DOMAIN_TO = 'https://app1.fdahuiugga2da9cc.com'
const CONTENT_HORIZONTAL_PADDING = scale(20)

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

// 小于该值的数字时间戳只能是秒（1e11 毫秒 = 1973 年，1e11 秒 = 5138 年）
const SECONDS_TIMESTAMP_MAX = 1e11

// 站内信 ctime 是毫秒，帮助中心 publishTime 是秒（如 1786588560），
// 直接丢给 dayjs 会被当成毫秒解析成 1970 年。
const toMillis = (value) => {
    if (value == null || value === '') return null

    const timestamp = Number(value)
    // 非数字（例如 '2026-08-14 10:00'）原样交给 dayjs 自己解析
    if (!Number.isFinite(timestamp)) return value
    if (timestamp <= 0) return null

    return timestamp < SECONDS_TIMESTAMP_MAX ? timestamp * 1000 : timestamp
}

// 两个详情接口字段名不完全一致，统一成页面使用的 actualTitle / actualContent / actualCtime
const normalizeDetail = (raw) => {
    const detail = raw ?? {}

    return {
        ...detail,
        actualTitle: detail.actualTitle ?? detail.title ?? '',
        actualContent: detail.actualContent ?? detail.content ?? '',
        // 站内信详情（/stat-msg/detail）给 ctime，帮助中心文章（/help-center/article/detail）给 publishTime
        actualCtime: toMillis(detail.ctime || detail.publishTime),
    }
}

const hasDetailContent = (detail) => Boolean(detail?.actualTitle || detail?.actualContent)

const normalizeAppUrl = (url) => {
    if (typeof url !== 'string') return ''

    const value = url.trim()
    if (!value) return ''

    // 后台 msx://xxx 链接约定映射为 App 内部 app://navigate/xxx 路由。
    if (/^msx:\/\//i.test(value)) {
        return `app://navigate/${value.replace(/^msx:\/\//i, '').replace(/^\/+/, '')}`
    }

    // 兼容后台下发的 msx.com/... 简写地址。
    if (/^msx\.com(?:\/|$)/i.test(value)) {
        return `https://${value}`
    }

    return value
}

const MessageDetail = ({ route }) => {
    const [messageDetails, setMessageDetails] = useState({})
    const [loading, setLoading] = useState(true)
    const [loadError, setLoadError] = useState(false)
    const [isEmpty, setIsEmpty] = useState(false)
    const { t, i18n } = useTranslation()
    const {
        alias,
        title,
        id,
        uniqueId,
        classKey,
        ctime,
        app_url: routeAppUrl,
    } = route?.params ?? {}
    const { width } = useWindowDimensions()
    const contentWidth = Math.max(width - CONTENT_HORIZONTAL_PADDING * 2, 0)
    // 列表页带过来的消息时间优先。帮助中心文章接口只返回文章自己的 publishTime，
    // 那是「文章发布时刻」，跟列表展示的「消息时刻」不是同一个时间，不对齐两页会打架。
    // 没有时间时 formatRelativeTime 返回空串，此时整行不渲染，避免只剩「发布于」。
    const publishedAt = formatRelativeTime(toMillis(ctime) ?? messageDetails?.actualCtime, t)
    const rawAppUrl = routeAppUrl || messageDetails?.app_url || ''
    const appUrl = normalizeAppUrl(rawAppUrl)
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

    useLayoutEffect(() => {
        if (title) navigation.setOptions({ title })
    }, [navigation, title])

    function decodeHtml(html) {
        return html
            .replace(/\\u003c/g, '<')
            .replace(/\\u003e/g, '>')
            .replace(/\\u0026/g, '&')
    }

    const normalizeMessageContentHtml = (html) => {
        const decodedHtml = decodeHtml(html)

        return STOCK_ICON_REPLACE_DOMAINS.reduce(
            (normalizedHtml, domain) =>
                normalizedHtml.split(domain).join(STOCK_ICON_REPLACE_DOMAIN_TO),
            decodedHtml,
        )
    }

    // 正文里的自家链接（行情页、站内信详情、帮助中心文章）在 App 内跳转，
    // 而不是走 RenderHTML 默认的 Linking.openURL 打开系统浏览器。
    const handleMessageLinkPress = async (_, href) => {
        const routeInfo = resolveMsxWebLink(href)

        if (routeInfo?.type === 'spot') {
            navigateToStonks100Chart(navigation, { symbol: routeInfo.symbol })
            return
        }

        if (routeInfo?.type === 'contract') {
            navigation.navigate('ContractDetails', buildContractDetailsRouteParams(routeInfo))
            return
        }

        if (routeInfo?.type === 'noticeDetail' || routeInfo?.type === 'helpArticle') {
            // 正文里链到另一篇文章：入栈一个新的详情页，返回时还能回到当前这篇
            const params = {
                alias: routeInfo.alias,
                uniqueId: routeInfo.uniqueId,
                title,
            }
            if (navigation.push) navigation.push('MessageDetail', params)
            else navigation.navigate('MessageDetail', params)
            return
        }

        // 其余链接走 App 内 WebView（内部/外部），不再打开系统浏览器
        try {
            await openBannerLink({
                linkUrl: href,
                navigation,
                title: messageDetails?.actualTitle ?? '',
            })
        } catch (error) {
            console.error('Failed to open message link:', error)
        }
    }

    const handleMorePress = async () => {
        const normalizedUrl = normalizeAppUrl(appUrl)
        if (!normalizedUrl) return

        const messageID = id
        if (messageID != null && classKey) {
            const numericMessageID = Number(messageID)
            markNoticeClick({
                messageID: Number.isNaN(numericMessageID) ? messageID : numericMessageID,
                classKey,
                clickURL: rawAppUrl,
            }).catch((error) => {
                // 埋点失败不应阻断查看更多链接的正常打开。
                console.warn('上报查看更多点击埋点失败:', error)
            })
        }

        try {
            await handleMessageLinkPress(null, normalizedUrl)
        } catch (error) {
            console.error('打开消息查看更多链接失败:', error)
        }
    }

    const getMessageDetails = async () => {
        setLoading(true)
        setLoadError(false)
        setIsEmpty(false)

        let detail = null
        let networkFailure = false

        // 有 alias 就按 alias 查（只传 alias，不带 id）；没有 alias 的消息（如交易消息）
        // 按 classKey + id 查；帮助中心文章走 uniqueId 的文章接口。
        try {
            const res = uniqueId
                ? await getArticlDetail(i18n.language, uniqueId)
                : alias && classKey
                  ? await getMessageDetail({classKey, alias, langKey: i18n.language })
                  : classKey && id != null
                    ? await getMessageDetail({ classKey, id, langKey: i18n.language })
                    : await getArticlDetail(i18n.language, id)
            if (res?.extra?.code === 0) {
                detail = normalizeDetail(res.data)
            } else {
                // 服务端已经返回、只是业务码非 0：不是网络问题
                console.warn('获取消息详情返回异常码:', res?.extra?.code, res?.extra?.msg)
            }
        } catch (error) {
            console.error('获取消息详情失败:', error)
            networkFailure = isNetworkFailure(error)
        }

        if (hasDetailContent(detail)) {
            setMessageDetails(detail)
        } else {
            // 没拿到正文：网络问题给重新加载，其余按暂无数据展示
            setMessageDetails({})
            setLoadError(networkFailure)
            setIsEmpty(!networkFailure)
        }

        setLoading(false)
    }

    useEffect(() => {
        getMessageDetails()
    }, [classKey, alias, id, uniqueId, i18n.language])

    // 进入详情页即将该条消息标记为已读
    useEffect(() => {
        if (!classKey || id == null) return

        const markMessageRead = async () => {
            try {
                await markReadAll({ classKey, messageIDs: [id] })
                // 通知分类列表页更新该条消息的已读状态与未读数
                emitter.emit('MESSAGE_CENTER_MESSAGE_READ', { classKey, id })
            } catch (error) {
                console.error('标记消息已读失败:', error)
            }
        }

        markMessageRead()
    }, [classKey, id])

    return (
        <View className="flex-1" style={{ paddingBottom: insets.bottom }}>
            <View
                className="flex-row items-center border-[--color-border-header]"
                style={styles.breadcrumb}
            >
                <AppText className="text-[--color-text-weak]" style={styles.crumb}>
                    {t('msg_center_title')}
                </AppText>
                <ArrowRightIcon size={scale(16)} />
                <AppText className="text-[--color-text-weak]" style={styles.crumb}>
                    {title}
                </AppText>
                <ArrowRightIcon size={scale(16)} />
                <AppText className="text-[--color-text] font-normal" style={styles.crumb}>
                    {t('msg_center_article')}
                </AppText>
            </View>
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
                        {Array.from({ length: 8 }).map((_, index) => (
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
            ) : loadError ? (
                <LoadFailed onRetry={getMessageDetails} retrying={loading} />
            ) : isEmpty ? (
                <View className="flex-1 items-center justify-center">
                    <EmptyDataComponent showEmpty={true} customText={t('common_no_related_data')} />
                </View>
            ) : (
                <ScrollView
                    className="flex-1"
                    style={styles.detailContent}
                    showsVerticalScrollIndicator={false}
                >
                    <AppText
                        className="text-[--color-text]"
                        fontFamily="medium"
                        style={styles.title}
                    >
                        {messageDetails?.actualTitle ?? ''}
                    </AppText>
                    {!!publishedAt && (
                        <AppText
                            className="text-[--color-text-weak]"
                            fontFamily="regular"
                            useFontForAllLanguages
                            style={styles.publishTime}
                        >
                            {t('msg_center_published_at', { date: publishedAt })}
                        </AppText>
                    )}
                    <RenderHTML
                        contentWidth={contentWidth}
                        source={{
                            html: normalizeMessageContentHtml(messageDetails?.actualContent ?? ''),
                        }}
                        renderers={articleRenderers}
                        renderersProps={{
                            a: {
                                onPress: handleMessageLinkPress,
                            },
                            table: tableProps,
                        }}
                        {...articleHtmlProps}
                    />
                    {!!appUrl && (
                        <Pressable
                            onPress={handleMorePress}
                            accessibilityRole="button"
                            style={styles.moreButton}
                        >
                            <AppText
                                className="text-[--color-text-green-deep]"
                                fontFamily="medium"
                                style={styles.moreButtonText}
                            >
                                {t('commonall_text_btn_view_more')}
                            </AppText>
                        </Pressable>
                    )}
                </ScrollView>
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    breadcrumb: {
        paddingVertical: scale(16),
        paddingHorizontal: scale(20),
        gap: scale(8),
        borderBottomWidth: 1,
    },
    crumb: {
        fontSize: scale(14),
    },
    skeletonColumn: {
        gap: scale(8),
        paddingHorizontal: scale(20),
        paddingTop: scale(16),
    },
    skeletonTitleRow: {
        width: '100%',
        height: scale(32),
    },
    skeletonMetaRow: {
        width: scale(160),
        height: scale(16),
        marginTop: scale(8),
        alignSelf: 'flex-start',
    },
    skeletonContentRow: {
        width: '100%',
        height: scale(24),
    },
    skeletonContentRowFirst: {
        marginTop: scale(32),
    },
    skeletonContentRowSpacing: {
        marginTop: scale(8),
    },
    title: {
        fontSize: scale(20),
        marginTop: scale(16),
    },
    publishTime: {
        marginTop: scale(8),
        marginBottom: scale(20),
        fontSize: scale(12),
    },
    detailContent: {
        paddingHorizontal: scale(20),
    },
    moreButton: {
        width: '100%',
        height: scale(22),
        marginTop: scale(20),
        marginBottom: scale(84),
        justifyContent: 'center',
    },
    moreButtonText: {
        fontSize: scale(16),
        lineHeight: scale(22),
    },
})

export default MessageDetail
