import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { useEffect, useMemo, useState } from 'react'
import { Image, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import SkeletonLoading from 'expo-skeleton-loading'
import { useSelector } from 'react-redux'
import RenderHTML, { useIMGElementProps } from 'react-native-render-html'
import { getAnnouncementDetail, getLegacyAnnouncementDetail } from '@/api/announcement'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import AppText from '@/components/AppText'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import { buildContractDetailsRouteParams } from '@/features/trade/shared/utils/contractDetailsRoute'
import { navigateToStonks100Chart } from '@/utils/rwaSpotChartNav'
import { createArticleRenderHtmlProps } from '@/utils/renderHtmlStyles'
import { openBannerLink } from '@/utils/bannerLink'

const STOCK_ICON_REPLACE_DOMAINS = ['https://testv2.test9529.xyz', 'https://mystonks.org']
const STOCK_ICON_REPLACE_DOMAIN_TO = 'https://app1.fdahuiugga2da9cc.com'
const INTERNAL_STOCK_DETAILS_HOSTS = new Set(['msx.com', 'www.msx.com'])
const CONTENT_HORIZONTAL_PADDING = proportionalScale(16)
const SECONDS_TIMESTAMP_MAX = 1e11

const toMillis = (value) => {
    if (value == null || value === '') return null

    const timestamp = Number(value)
    if (!Number.isFinite(timestamp)) return value

    return timestamp > 0 && timestamp < SECONDS_TIMESTAMP_MAX ? timestamp * 1000 : timestamp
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
    subTitle: {
        marginVertical: proportionalVerticalScale(40),
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(24),
    },
    htmlParagraph: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(24),
        paddingVertical: proportionalVerticalScale(8),
    },
    htmlHeading: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(24),
        marginTop: proportionalVerticalScale(20),
        marginBottom: proportionalVerticalScale(12),
    },
    htmlHeadingLarge: {
        fontSize: proportionalFontScale(22),
        lineHeight: proportionalVerticalScale(32),
        marginTop: proportionalVerticalScale(24),
        marginBottom: proportionalVerticalScale(12),
        fontWeight: 'bold',
    },
    htmlList: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(24),
        marginBottom: proportionalVerticalScale(8),
    },
    htmlStrong: {
        fontSize: proportionalFontScale(16),
        fontWeight: 'bold',
    },
    sectionDivider: {
        height: 1,
        marginVertical: proportionalVerticalScale(20),
    },
    htmlTableScroll: {
        marginTop: proportionalVerticalScale(16),
        marginBottom: proportionalVerticalScale(16),
    },
    htmlTable: {
        borderTopWidth: 1,
        borderLeftWidth: 1,
    },
    htmlTableRow: {
        flexDirection: 'row',
    },
    htmlTableCell: {
        minWidth: proportionalScale(88),
        borderRightWidth: 1,
        borderBottomWidth: 1,
        paddingHorizontal: proportionalScale(10),
        paddingVertical: proportionalVerticalScale(8),
        justifyContent: 'center',
    },
    htmlTableCellText: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(20),
    },
    htmlTableHeaderText: {
        fontWeight: '600',
    },
})

const getHtmlNodeTagName = (node) =>
    String(node?.tagName || node?.domNode?.name || '').toLowerCase()

const getHtmlNodeAttribute = (node, name) => {
    const attrs = node?.attributes || node?.domNode?.attribs || {}
    const camelName = name.replace(/span$/i, 'Span')

    return attrs[name] ?? attrs[name.toLowerCase()] ?? attrs[camelName]
}

const getHtmlNodeText = (node) => {
    if (!node) return ''

    if (typeof node.data === 'string') return node.data
    if (typeof node.domNode?.data === 'string') return node.domNode.data

    return (node.children || []).map(getHtmlNodeText).join('')
}

const collectHtmlNodesByTagName = (node, tagName) => {
    const children = node?.children || []

    return children.flatMap((child) => {
        const childTagName = getHtmlNodeTagName(child)
        const nested = collectHtmlNodesByTagName(child, tagName)

        return childTagName === tagName ? [child, ...nested] : nested
    })
}

const getTableCellSpan = (cell) => {
    const parsedColSpan = Number(getHtmlNodeAttribute(cell, 'colspan') || 1)

    return Number.isFinite(parsedColSpan) && parsedColSpan > 0 ? parsedColSpan : 1
}

const extractTableRows = (tableNode) =>
    collectHtmlNodesByTagName(tableNode, 'tr')
        .map((row) =>
            (row.children || [])
                .filter((cell) => ['td', 'th'].includes(getHtmlNodeTagName(cell)))
                .map((cell) => ({
                    text: getHtmlNodeText(cell).trim(),
                    isHeader: getHtmlNodeTagName(cell) === 'th',
                    colSpan: getTableCellSpan(cell),
                })),
        )
        .filter((row) => row.length > 0)

const AnnouncementDetails = ({ route }) => {
    const [announcementDetails, setAnnouncementDetails] = useState({})
    const [loading, setLoading] = useState(true)
    const { t, i18n } = useTranslation()
    const { id, uniqueId } = route?.params ?? {}
    const { width } = useWindowDimensions()
    const contentWidth = width - CONTENT_HORIZONTAL_PADDING * 2
    const theme = useSelector((state) => state.user.theme)
    const insets = useSafeAreaInsets()
    const navigation = useNavigation()
    const htmlTextColor = theme === 'dark' ? '#fafafa' : '#111111'
    const htmlBorderColor = theme === 'dark' ? 'rgba(255, 255, 255, 0.12)' : '#f2f2f2'
    const htmlSurfaceColor = theme === 'dark' ? '#333333' : '#f2f2f2'
    const articleHtmlProps = createArticleRenderHtmlProps({
        textColor: htmlTextColor,
        weakTextColor: theme === 'dark' ? 'rgba(250, 250, 250, 0.72)' : '#666666',
        linkColor: '#4a99e9',
        borderColor: htmlBorderColor,
        surfaceColor: htmlSurfaceColor,
    })
    const renderers = useMemo(
        () => ({
            img: ArticleImgRenderer,
            table: ({ tnode }) => {
                const rows = extractTableRows(tnode)
                const columnCount = Math.max(
                    1,
                    ...rows.map((row) =>
                        row.reduce((total, cell) => total + (cell.colSpan || 1), 0),
                    ),
                )
                const tableWidth = Math.max(contentWidth, proportionalScale(columnCount * 88))

                if (rows.length === 0) return null

                return (
                    <ScrollView
                        horizontal
                        nestedScrollEnabled
                        showsHorizontalScrollIndicator
                        style={styles.htmlTableScroll}
                    >
                        <View
                            style={[
                                styles.htmlTable,
                                {
                                    width: tableWidth,
                                    borderColor: htmlBorderColor,
                                },
                            ]}
                        >
                            {rows.map((row, rowIndex) => (
                                <View key={rowIndex} style={styles.htmlTableRow}>
                                    {row.map((cell, cellIndex) => (
                                        <View
                                            key={cellIndex}
                                            style={[
                                                styles.htmlTableCell,
                                                {
                                                    flex: cell.colSpan,
                                                    borderColor: htmlBorderColor,
                                                    backgroundColor: cell.isHeader
                                                        ? htmlSurfaceColor
                                                        : 'transparent',
                                                },
                                            ]}
                                        >
                                            <Text
                                                style={[
                                                    styles.htmlTableCellText,
                                                    { color: htmlTextColor },
                                                    cell.isHeader && styles.htmlTableHeaderText,
                                                ]}
                                            >
                                                {cell.text}
                                            </Text>
                                        </View>
                                    ))}
                                </View>
                            ))}
                        </View>
                    </ScrollView>
                )
            },
        }),
        [contentWidth, htmlBorderColor, htmlSurfaceColor, htmlTextColor],
    )

    const formatAnnouncementTime = (timestamp) => {
        if (!timestamp) return ''

        const now = dayjs()
        const publishTime = dayjs(toMillis(timestamp))
        const hoursDiff = now.diff(publishTime, 'hour')

        if (hoursDiff < 24) {
            if (hoursDiff === 0) {
                return t('stonks_mypoint_just_now')
            }
            return `${hoursDiff}${t('stonks_mypoint_hours_ago')}`
        }

        return publishTime.format('YYYY-MM-DD HH:mm')
    }

    const decodeHtml = (html) => {
        if (!html) return ''

        return html
            .replace(/\\u003c/g, '<')
            .replace(/\\u003e/g, '>')
            .replace(/\\u0026/g, '&')
    }

    const normalizeAnnouncementHtml = (html) => {
        const decodedHtml = decodeHtml(html)

        return STOCK_ICON_REPLACE_DOMAINS.reduce(
            (normalizedHtml, domain) =>
                normalizedHtml.split(domain).join(STOCK_ICON_REPLACE_DOMAIN_TO),
            decodedHtml,
        )
    }

    const extractInternalRoute = (href) => {
        if (!href) return ''

        try {
            const url = new URL(href)
            if (!INTERNAL_STOCK_DETAILS_HOSTS.has(url.hostname)) return ''

            const stockMatch = url.pathname.match(/^\/stock-details\/([^/?#]+)/i)
            if (stockMatch?.[1]) {
                return {
                    type: 'spot',
                    symbol: decodeURIComponent(stockMatch[1]).trim(),
                }
            }

            const contractMatch = url.pathname.match(/^\/contract-trading\/([^/?#]+)/i)
            if (contractMatch?.[1]) {
                return {
                    type: 'contract',
                    symbol: decodeURIComponent(contractMatch[1]).trim(),
                }
            }
        } catch {
            return null
        }

        return null
    }

    const handleAnnouncementLinkPress = async (_, href) => {
        // 兼容之前写法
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
        try {
            const parsed = await openBannerLink({
                linkUrl: href,
                navigation,
                title: announcementDetails?.actualTitle || t('account_asset_announcement_details'),
            })

            if (parsed?.type === 'invalid' || parsed?.type === 'unknown') {
                console.warn('[AnnouncementDetails] unsupported link:', href, parsed)
            }
        } catch (error) {
            console.error('Failed to open announcement link:', error)
        }

        // if (!href) return
        // try {
        //     const canOpen = await Linking.canOpenURL(href)
        //     if (canOpen) {
        //         await Linking.openURL(href)
        //     }
        // } catch (error) {
        //     console.error('Failed to open announcement link:', error)
        // }
    }

    const loadAnnouncementDetails = async () => {
        setLoading(true)

        try {
            const res =
                id !== undefined && id !== null
                    ? await getLegacyAnnouncementDetail({
                          id: Number(id),
                          classKey: 'system_msg',
                      })
                    : await getAnnouncementDetail({
                          uniqueId,
                          langKey: i18n.language,
                      })
            if (res?.extra?.code === 0) {
                const detail = res.data ?? {}
                setAnnouncementDetails({
                    ...detail,
                    actualTitle: detail.actualTitle ?? detail.title ?? '',
                    actualContent: detail.actualContent ?? detail.content ?? '',
                    ctime: detail.ctime ?? detail.publishTime,
                })
            }
        } catch (error) {
            console.error('Failed to fetch announcement details:', error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        loadAnnouncementDetails()
    }, [id, uniqueId, i18n.language])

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
                        />
                        <View
                            className="bg-[--color-background-primary100] rounded"
                            style={styles.skeletonTitleRow}
                        />
                        <View
                            className="bg-[--color-background-primary100] rounded"
                            style={styles.skeletonMetaRow}
                        />
                        <View
                            className="bg-[--color-background-primary100] rounded"
                            style={[styles.skeletonContentRow, styles.skeletonContentRowFirst]}
                        />
                        {Array.from({ length: 8 }).map((_, index) => (
                            <View
                                key={index}
                                className="bg-[--color-background-primary100] rounded"
                                style={[
                                    styles.skeletonContentRow,
                                    styles.skeletonContentRowSpacing,
                                ]}
                            />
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
                        {announcementDetails?.actualTitle ?? ''}
                    </AppText>
                    <AppText
                        className="text-[--color-text-weak]"
                        fontFamily="regular"
                        useFontForAllLanguages
                        style={styles.publishTime}
                    >
                        {formatAnnouncementTime(announcementDetails?.ctime)}
                    </AppText>
                    <View className="bg-[--color-border-line]" style={styles.sectionDivider} />

                    <RenderHTML
                        contentWidth={contentWidth}
                        source={{
                            html: normalizeAnnouncementHtml(
                                announcementDetails?.actualContent ?? '',
                            ),
                        }}
                        renderersProps={{
                            a: {
                                onPress: handleAnnouncementLinkPress,
                            },
                        }}
                        renderers={renderers}
                        {...articleHtmlProps}
                    />
                </ScrollView>
            )}
        </View>
    )
}

export default AnnouncementDetails
