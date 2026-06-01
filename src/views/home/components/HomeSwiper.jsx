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
import { VStack } from '@/components/ui'
const AUTOPLAY_MS = 4000
const PAUSE_AFTER_INTERACTION_MS = 5000
const BANNER_IMAGE_REPLACE_DOMAINS = ['https://mystonks.org']
const BANNER_IMAGE_REPLACE_DOMAIN_TO = 'https://app1.fluxarazenqiopulseva.mobi'

const styles = StyleSheet.create({
    pager: {
        width: '100%',
        height: proportionalVerticalScale(117),
        marginTop: proportionalVerticalScale(28),
        paddingHorizontal: proportionalScale(16),
        position: 'relative',
    },
    pagerViewport: {
        flex: 1,
        borderRadius: proportionalScale(12),
        overflow: 'hidden',
        backgroundColor: 'transparent',
    },
    pagerView: {
        flex: 1,
    },
    pageCard: {
        flex: 1,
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
        fontSize: proportionalFontScale(14),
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
    cardMedia: {
        zIndex: 10,
        position: 'absolute',
        top: proportionalScale(6),
        right: 30,
        justifyContent: 'center',
        alignItems: 'center',
    },
    pageIndex: {
        fontSize: proportionalFontScale(10),
        lineHeight: proportionalFontScale(18),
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
    const pendingLoopJumpRef = useRef(null)
    const userInteractingRef = useRef(false)

    const [activePage, setActivePage] = useState(0)
    const bannerList = useMemo(() => normalizeBannerList(homeBannerConfig), [homeBannerConfig])
    const pageCount = bannerList.length

    useEffect(() => {
        const nextIndex = Math.min(currentIndexRef.current, Math.max(pageCount - 1, 0))
        currentIndexRef.current = nextIndex
        setActivePage((prev) => Math.min(prev, Math.max(pageCount - 1, 0)))

        requestAnimationFrame(() => {
            pagerRef.current?.setPageWithoutAnimation?.(pageCount > 1 ? nextIndex + 1 : 0)
        })

        if (pageCount <= 1 && pagerTimerRef.current) {
            clearInterval(pagerTimerRef.current)
            pagerTimerRef.current = null
        }
    }, [pageCount])

    const goToNextPage = useCallback(() => {
        if (pageCount <= 1) return

        const nextVirtualPage =
            currentIndexRef.current >= pageCount - 1 ? pageCount + 1 : currentIndexRef.current + 2
        if (pagerRef.current && typeof pagerRef.current.setPage === 'function') {
            try {
                pagerRef.current.setPage(nextVirtualPage)
            } catch (error) {
                pagerRef.current?.setPageWithoutAnimation?.(
                    currentIndexRef.current >= pageCount - 1 ? 1 : nextVirtualPage,
                )
            }
        }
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

            if (pageCount > 1 && nextIndex === 0) {
                const lastIndex = pageCount - 1
                currentIndexRef.current = lastIndex
                setActivePage(lastIndex)
                pendingLoopJumpRef.current = pageCount
                return
            }

            if (pageCount > 1 && nextIndex === pageCount + 1) {
                currentIndexRef.current = 0
                setActivePage(0)
                pendingLoopJumpRef.current = 1
                return
            }

            pendingLoopJumpRef.current = null
            const realIndex = pageCount > 1 ? nextIndex - 1 : nextIndex
            currentIndexRef.current = realIndex
            setActivePage(realIndex)
        },
        [pageCount],
    )

    const pauseAutoPlayForInteraction = useCallback(() => {
        userInteractingRef.current = true

        if (pagerTimerRef.current) {
            clearInterval(pagerTimerRef.current)
            pagerTimerRef.current = null
        }

        if (resumeTimerRef.current) {
            clearTimeout(resumeTimerRef.current)
            resumeTimerRef.current = null
        }
    }, [])

    const resumeAutoPlayAfterInteraction = useCallback(() => {
        if (!userInteractingRef.current) return

        userInteractingRef.current = false

        if (resumeTimerRef.current) {
            clearTimeout(resumeTimerRef.current)
        }

        resumeTimerRef.current = setTimeout(() => {
            startAutoPlay()
            resumeTimerRef.current = null
        }, PAUSE_AFTER_INTERACTION_MS)
    }, [startAutoPlay])

    const onPageScrollStateChanged = useCallback(
        (event) => {
            const pageScrollState = event?.nativeEvent?.pageScrollState

            if (pageScrollState === 'dragging') {
                pauseAutoPlayForInteraction()
                return
            }

            if (pageScrollState !== 'idle') return

            if (pendingLoopJumpRef.current != null) {
                const targetPage = pendingLoopJumpRef.current
                pendingLoopJumpRef.current = null
                pagerRef.current?.setPageWithoutAnimation?.(targetPage)
            }

            resumeAutoPlayAfterInteraction()
        },
        [pauseAutoPlayForInteraction, resumeAutoPlayAfterInteraction],
    )

    const pages = useMemo(() => {
        const renderBanner = (banner, index, isLoopClone = false) => {
            const useDarkImage =
                theme === 'dark' &&
                typeof banner?.dark_img_url === 'string' &&
                banner.dark_img_url.trim()
            const imageUri = normalizeBannerImageUrl(
                useDarkImage ? banner.dark_img_url : banner.img_url,
            )

            return (
                <Pressable
                    key={`${isLoopClone ? 'loop-clone-' : ''}${
                        banner.id || `${banner.link_url}-${banner.sort}` || index
                    }`}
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
                            className="text-[--color-text-primary]"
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
        }

        if (bannerList.length <= 1) {
            return bannerList.map((banner, index) => renderBanner(banner, index))
        }

        const renderedPages = [
            renderBanner(bannerList[bannerList.length - 1], -1, true),
            ...bannerList.map((banner, index) => renderBanner(banner, index)),
            renderBanner(bannerList[0], bannerList.length, true),
        ]

        return renderedPages
    }, [bannerList, handleBannerPress, theme])

    if (pageCount === 0) {
        return null
    }

    return (
        <View style={styles.pager}>
            <View style={styles.pagerViewport}>
                <PagerView
                    ref={pagerRef}
                    initialPage={pageCount > 1 ? 1 : 0}
                    style={styles.pagerView}
                    onPageSelected={onPageSelected}
                    onPageScrollStateChanged={onPageScrollStateChanged}
                >
                    {pages}
                </PagerView>
            </View>
            <VStack style={styles.cardMedia}>
                <AppText className="text-[--color-text]" style={styles.pageIndex}>
                    {activePage + 1}
                    <AppText className="text-[--color-text-subtle]" fontFamily="regular">
                        /{pageCount}
                    </AppText>
                </AppText>
            </VStack>
        </View>
    )
}

export default HomeSwiper
