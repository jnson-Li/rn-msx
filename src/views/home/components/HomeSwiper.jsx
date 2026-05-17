import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Image } from 'expo-image'
import { useIsFocused } from '@react-navigation/native'
import PagerView from 'react-native-pager-view'
import { Pressable, StyleSheet, View } from 'react-native'
import { useSelector } from 'react-redux'
import AppText from '@/components/AppText'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import { openBannerLink } from '@/utils/bannerLink'

const AUTOPLAY_MS = 4000
const PAUSE_AFTER_INTERACTION_MS = 5000
const BANNER_IMAGE_REPLACE_DOMAINS = ['https://mystonks.org']
const BANNER_IMAGE_REPLACE_DOMAIN_TO = 'https://app1.fluxarazenqiopulseva.mobi'

const styles = StyleSheet.create({
    pager: {
        width: '100%',
        height: proportionalVerticalScale(117),
        marginTop: proportionalVerticalScale(28),
        borderRadius: proportionalScale(12),
        overflow: 'hidden',
        paddingHorizontal: proportionalScale(16),
    },
    pageCard: {
        flex: 1,
        borderRadius: proportionalScale(12),
        overflow: 'hidden',
        flexDirection: 'row',
        alignItems: 'center',
    },
    image: {
        width: proportionalScale(88),
        height: proportionalVerticalScale(88),
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'transparent',
    },
    content: {
        flex: 1,
        paddingHorizontal: proportionalScale(18),
        paddingVertical: proportionalVerticalScale(14),
    },
    title: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(20),
    },
    desc: {
        marginTop: proportionalVerticalScale(8),
        fontSize: proportionalFontScale(13),
        lineHeight: proportionalFontScale(18),
        // maxWidth: '74%',
    },
    media: {
        width: proportionalScale(104),
        alignItems: 'center',
        justifyContent: 'center',
        paddingRight: proportionalScale(8),
    },
    dots: {
        position: 'absolute',
        bottom: proportionalVerticalScale(10),
        left: 0,
        right: 0,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: proportionalScale(6),
    },
    dot: {
        width: proportionalScale(6),
        height: proportionalScale(6),
        borderRadius: proportionalScale(3),
    },
    dotActive: {
        width: proportionalScale(16),
    },
})

const normalizeBannerList = (list) => {
    if (!Array.isArray(list)) return []

    return list
        .filter((item) => Number(item?.status) === 1 && item?.link_url && item?.img_url)
        .sort((left, right) => Number(left?.sort || 0) - Number(right?.sort || 0))
}

const normalizeBannerImageUrl = (url) => {
    if (typeof url !== 'string') return url

    const matchedDomain = BANNER_IMAGE_REPLACE_DOMAINS.find((domain) => url.startsWith(domain))

    return matchedDomain
        ? `${BANNER_IMAGE_REPLACE_DOMAIN_TO}${url.slice(matchedDomain.length)}`
        : url
}

const HomeSwiper = ({ navigation }) => {
    const isFocused = useIsFocused()
    const { requireLogin } = useRequireLogin()
    const theme = useSelector((state) => state.user.theme)
    const homeBannerConfig = useSelector((state) => state.appFlags.homeBannerConfig)
    const pagerRef = useRef(null)
    const pagerTimerRef = useRef(null)
    const resumeTimerRef = useRef(null)
    const currentIndexRef = useRef(0)

    const [activePage, setActivePage] = useState(0)
    const bannerList = useMemo(() => normalizeBannerList(homeBannerConfig), [homeBannerConfig])
    const pageCount = bannerList.length

    useEffect(() => {
        currentIndexRef.current = Math.min(currentIndexRef.current, Math.max(pageCount - 1, 0))
        setActivePage((prev) => Math.min(prev, Math.max(pageCount - 1, 0)))

        if (pageCount <= 1 && pagerTimerRef.current) {
            clearInterval(pagerTimerRef.current)
            pagerTimerRef.current = null
        }
    }, [pageCount])

    const goToNextPage = useCallback(() => {
        if (pageCount <= 1) return

        const next = (currentIndexRef.current + 1) % pageCount
        if (pagerRef.current && typeof pagerRef.current.setPage === 'function') {
            try {
                pagerRef.current.setPage(next)
            } catch (error) {
                pagerRef.current?.setPageWithoutAnimation?.(next)
            }
        }

        currentIndexRef.current = next
        setActivePage(next)
    }, [pageCount])

    const startAutoPlay = useCallback(() => {
        if (pageCount <= 1 || pagerTimerRef.current) return

        pagerTimerRef.current = setInterval(() => {
            goToNextPage()
        }, AUTOPLAY_MS)
    }, [goToNextPage, pageCount])

    const stopAutoPlay = useCallback(() => {
        if (pagerTimerRef.current) {
            clearInterval(pagerTimerRef.current)
            pagerTimerRef.current = null
        }

        if (resumeTimerRef.current) {
            clearTimeout(resumeTimerRef.current)
            resumeTimerRef.current = null
        }
    }, [])

    const pauseAndResumeLater = useCallback(() => {
        if (pagerTimerRef.current) {
            clearInterval(pagerTimerRef.current)
            pagerTimerRef.current = null
        }

        if (resumeTimerRef.current) {
            clearTimeout(resumeTimerRef.current)
        }

        resumeTimerRef.current = setTimeout(() => {
            startAutoPlay()
            resumeTimerRef.current = null
        }, PAUSE_AFTER_INTERACTION_MS)
    }, [startAutoPlay])

    useEffect(() => {
        if (isFocused) {
            startAutoPlay()
        } else {
            stopAutoPlay()
        }

        return () => {
            stopAutoPlay()
        }
    }, [isFocused, startAutoPlay, stopAutoPlay])

    useEffect(() => {
        return () => {
            stopAutoPlay()
        }
    }, [stopAutoPlay])

    const handleBannerPress = useCallback(
        async (banner) => {
            const openTarget = async () => {
                const parsed = await openBannerLink({
                    linkUrl: banner?.link_url,
                    navigation,
                    // title: banner?.title,
                })

                if (parsed.type === 'unknown' || parsed.type === 'invalid') {
                    console.warn('[HomeSwiper] unsupported banner link:', banner?.link_url)
                }
            }

            if (Number(banner?.need_login) === 1) {
                requireLogin(() => {
                    openTarget()
                })
                return
            }

            await openTarget()
        },
        [navigation, requireLogin],
    )

    const onPageSelected = useCallback(
        (event) => {
            const nextIndex = event?.nativeEvent?.position ?? 0
            currentIndexRef.current = nextIndex
            setActivePage(nextIndex)
            pauseAndResumeLater()
        },
        [pauseAndResumeLater],
    )

    const onPageTouchStart = useCallback(() => {
        if (pagerTimerRef.current) {
            clearInterval(pagerTimerRef.current)
            pagerTimerRef.current = null
        }

        if (resumeTimerRef.current) {
            clearTimeout(resumeTimerRef.current)
            resumeTimerRef.current = null
        }
    }, [])

    const onPageTouchEnd = useCallback(() => {
        if (resumeTimerRef.current) {
            clearTimeout(resumeTimerRef.current)
        }

        resumeTimerRef.current = setTimeout(() => {
            startAutoPlay()
            resumeTimerRef.current = null
        }, PAUSE_AFTER_INTERACTION_MS)
    }, [startAutoPlay])

    const pages = useMemo(
        () =>
            bannerList.map((banner) => {
                const useDarkImage =
                    theme === 'dark' &&
                    typeof banner?.dark_img_url === 'string' &&
                    banner.dark_img_url.trim()
                const imageUri = normalizeBannerImageUrl(
                    useDarkImage ? banner.dark_img_url : banner.img_url,
                )

                return (
                    <Pressable
                        key={banner.id || `${banner.link_url}-${banner.sort}`}
                        onPress={() => handleBannerPress(banner)}
                        className="bg-[--background-color-bg-rh]"
                        style={styles.pageCard}
                    >
                        <View style={styles.overlay} />
                        <View style={styles.content}>
                            <AppText
                                className="text-[--color-text] font-medium"
                                style={styles.title}
                                fontFamily="medium"
                                numberOfLines={1}
                            >
                                {banner.title}
                            </AppText>
                            <AppText
                                className="text-[--color-text-weak]"
                                style={styles.desc}
                                fontFamily="regular"
                                numberOfLines={2}
                                ellipsizeMode="tail"
                            >
                                {banner.content}
                            </AppText>
                        </View>
                        <View style={styles.media}>
                            <Image
                                source={{ uri: imageUri }}
                                style={styles.image}
                                contentFit="contain"
                            />
                        </View>
                    </Pressable>
                )
            }),
        [bannerList, handleBannerPress, theme],
    )

    if (pageCount === 0) {
        return null
    }

    return (
        <View style={styles.pager}>
            <PagerView
                ref={pagerRef}
                initialPage={0}
                style={{ flex: 1 }}
                onPageSelected={onPageSelected}
                onTouchStart={onPageTouchStart}
                onTouchEnd={onPageTouchEnd}
            >
                {pages}
            </PagerView>
            {pageCount > 1 && (
                <View style={styles.dots}>
                    {Array.from({ length: pageCount }).map((_, index) => (
                        <View
                            key={`dot-${index}`}
                            className={
                                activePage === index
                                    ? 'bg-[--color-text]'
                                    : 'bg-[--color-background-primary300]'
                            }
                            style={[styles.dot, activePage === index && styles.dotActive]}
                        />
                    ))}
                </View>
            )}
        </View>
    )
}

export default HomeSwiper
