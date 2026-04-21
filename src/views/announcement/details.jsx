import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { useEffect, useState } from 'react'
import { View, ScrollView, useWindowDimensions } from 'react-native'
import SkeletonLoading from 'expo-skeleton-loading'
import { useSelector } from 'react-redux'
import RenderHTML from 'react-native-render-html'
import { getAnnouncementDetail } from '@/api/announcement'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import AppText from '@/components/AppText'

const AnnouncementDetails = ({ route }) => {
    const [announcementDetails, setAnnouncementDetails] = useState({})
    const [loading, setLoading] = useState(true)
    const { t, i18n } = useTranslation()
    const { id } = route?.params ?? {}
    const { width } = useWindowDimensions()
    const theme = useSelector((state) => state.user.theme)
    const insets = useSafeAreaInsets()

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

    const loadAnnouncementDetails = async () => {
        setLoading(true)

        try {
            const res = await getAnnouncementDetail({
                id: Number(id),
                classKey: 'system_msg',
                langKey: i18n.language,
            })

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
                        <View className="w-full h-8 rounded bg-[--color-background-primary100]" />
                        <View className="w-full h-8 rounded bg-[--color-background-primary100]" />
                        <View className="w-40 mt-8 h-4 rounded bg-[--color-background-primary100]" />
                        <View className="w-full mt-8 h-6 rounded bg-[--color-background-primary100]" />
                        <View className="w-full mt-2 h-6 rounded bg-[--color-background-primary100]" />
                        <View className="w-full mt-2 h-6 rounded bg-[--color-background-primary100]" />
                        <View className="w-full mt-2 h-6 rounded bg-[--color-background-primary100]" />
                        <View className="w-full mt-2 h-6 rounded bg-[--color-background-primary100]" />
                        <View className="w-full mt-2 h-6 rounded bg-[--color-background-primary100]" />
                    </View>
                </SkeletonLoading>
            ) : (
                <ScrollView showsVerticalScrollIndicator={false}>
                    <AppText
                        className="text-[--color-text] text-[20px] font-medium"
                        fontFamily="medium"
                    >
                        {announcementDetails?.actualTitle ?? ''}
                    </AppText>
                    <AppText
                        className="text-[--color-text-weak] mt-6 text-[14px]"
                        fontFamily="regular"
                        useFontForAllLanguages
                    >
                        {formatAnnouncementTime(announcementDetails?.ctime)}
                    </AppText>
                    {!!announcementDetails?.actualSmallTitle && (
                        <AppText
                            className="text-[--color-text] text-[16px] my-10"
                            fontFamily="regular"
                        >
                            {announcementDetails.actualSmallTitle}
                        </AppText>
                    )}
                    <RenderHTML
                        contentWidth={width}
                        source={{ html: decodeHtml(announcementDetails?.actualContent ?? '') }}
                        tagsStyles={{
                            p: {
                                color: theme === 'dark' ? '#fff' : '#000',
                            },
                            li: {
                                color: theme === 'dark' ? '#fff' : '#000',
                            },
                            ul: {
                                color: theme === 'dark' ? '#fff' : '#000',
                            },
                            h1: {
                                color: theme === 'dark' ? '#fff' : '#000',
                            },
                            h2: {
                                color: theme === 'dark' ? '#fff' : '#000',
                            },
                            h3: {
                                color: theme === 'dark' ? '#fff' : '#000',
                            },
                            h4: {
                                color: theme === 'dark' ? '#fff' : '#000',
                            },
                        }}
                    />
                </ScrollView>
            )}
        </View>
    )
}

export default AnnouncementDetails
