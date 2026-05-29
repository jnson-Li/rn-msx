import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { useEffect, useState } from 'react'
import { Linking, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import SkeletonLoading from 'expo-skeleton-loading'
import { useSelector } from 'react-redux'
import RenderHTML from 'react-native-render-html'
import { getAnnouncementDetail } from '@/api/announcement'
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

const STOCK_ICON_REPLACE_DOMAINS = ['https://test.test9529.xyz', 'https://mystonks.org']
const STOCK_ICON_REPLACE_DOMAIN_TO = 'https://app1.fluxarazenqiopulseva.mobi'
const INTERNAL_STOCK_DETAILS_HOSTS = new Set(['msx.com', 'www.msx.com'])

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
})

const AnnouncementDetails = ({ route }) => {
    const [announcementDetails, setAnnouncementDetails] = useState({})
    const [loading, setLoading] = useState(true)
    const { t, i18n } = useTranslation()
    const { id } = route?.params ?? {}
    const { width } = useWindowDimensions()
    const theme = useSelector((state) => state.user.theme)
    const insets = useSafeAreaInsets()
    const navigation = useNavigation()
    const htmlTextColor = theme === 'dark' ? '#fafafa' : '#111111'

    const formatAnnouncementTime = (timestamp) => {
        if (!timestamp) return ''

        const now = dayjs()
        const publishTime = dayjs(timestamp)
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
        const routeInfo = extractInternalRoute(href)
        if (routeInfo?.symbol) {
            if (routeInfo.type === 'spot') {
                navigateToStonks100Chart(navigation, { symbol: routeInfo.symbol })
                return
            }

            if (routeInfo.type === 'contract') {
                navigation.navigate(
                    'ContractDetails',
                    buildContractDetailsRouteParams(routeInfo),
                )
                return
            }

            return
        }

        if (!href) return

        try {
            const canOpen = await Linking.canOpenURL(href)
            if (canOpen) {
                await Linking.openURL(href)
            }
        } catch (error) {
            console.error('Failed to open announcement link:', error)
        }
    }

    const loadAnnouncementDetails = async () => {
        setLoading(true)

        try {
            const res = await getAnnouncementDetail({
                id: Number(id),
                classKey: 'system_msg',
                langKey: i18n.language,
            })
            console.log('[ res公告 ] >', res.data.actualContent)
            if (res?.extra?.code === 0) {
                setAnnouncementDetails(res.data ?? {})
            }
        } catch (error) {
            console.error('Failed to fetch announcement details:', error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        loadAnnouncementDetails()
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
                    {!!announcementDetails?.actualSmallTitle && (
                        <AppText
                            className="text-[--color-text]"
                            fontFamily="regular"
                            style={styles.subTitle}
                        >
                            {announcementDetails.actualSmallTitle}
                        </AppText>
                    )}
                    <RenderHTML
                        contentWidth={width}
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
                            h4: {
                                color: htmlTextColor,
                                ...styles.htmlHeading,
                            },
                            a: {
                                color: '#4a99e9',
                                textDecorationLine: 'underline',
                            },
                            h5: {
                                color: htmlTextColor,
                                ...styles.htmlHeading,
                            },
                            h6: {
                                color: htmlTextColor,
                                ...styles.htmlHeading,
                            },
                            strong: {
                                color: htmlTextColor,
                                ...styles.htmlStrong,
                            },
                        }}
                    />
                </ScrollView>
            )}
        </View>
    )
}

export default AnnouncementDetails
