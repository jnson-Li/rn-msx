import { useEffect, useCallback, useRef, useState } from 'react'
import { Image } from 'expo-image'
import { useTranslation } from 'react-i18next'
import { InteractionManager, Pressable, StyleSheet, View } from 'react-native'
import { VStack } from '@/components/ui'
import IpoIcon from '@/assets/icon/home/IpoIcon'
import MpointIcon from '@/assets/icon/home/MpointIcon'
import PagerView from 'react-native-pager-view'
import { useIsFocused } from '@react-navigation/native'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import AppText from '@/components/AppText'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import { useSelector } from 'react-redux'
import { navigationRef } from '@/navigation/navigation'
import { webviewControl } from '@/views/webview/WebViewProvider'
const styles = StyleSheet.create({
    pager: {
        width: '100%',
        height: proportionalVerticalScale(117),
        marginTop: proportionalVerticalScale(28),
        borderRadius: proportionalScale(12),
        overflow: 'hidden',
        paddingHorizontal: proportionalScale(16),
    },
    card: {
        paddingHorizontal: proportionalScale(18),
        borderRadius: proportionalScale(12),
        gap: proportionalScale(24),
    },
    cardTitle: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(20),
    },
    cardDesc: {
        marginTop: proportionalVerticalScale(8),
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(18),
    },
    cardMedia: {
        width: proportionalScale(80),
        height: proportionalVerticalScale(80),
        justifyContent: 'center',
        alignItems: 'center',
    },
    pageIndex: {
        position: 'absolute',
        top: -proportionalVerticalScale(12),
        right: -proportionalScale(2),
        fontSize: proportionalFontScale(10),
        lineHeight: proportionalFontScale(18),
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
    cardTextGroup: {
        flex: 1,
        gap: proportionalVerticalScale(4),
    },
})

const HomeSwiper = ({ navigation }) => {
    const { t, i18n } = useTranslation()
    const { requireLogin } = useRequireLogin()
    const isFocused = useIsFocused()
    const pagerRef = useRef(null)
    const [activePage, setActivePage] = useState(0)
    const appSysConfig = useSelector((state) => state.appFlags.appSysConfig)

    // ---- 新增 autoplay 管理相关 refs / state ----
    const AUTOPLAY_MS = 4000 // 自动翻页间隔
    const PAUSE_AFTER_INTERACTION_MS = 5000 // 用户交互后延迟恢复 autoplay

    const pagerTimerRef = useRef(null) // interval id for autoplay
    const resumeTimerRef = useRef(null) // timeout id that restarts autoplay after interaction
    const currentIndexRef = useRef(0) // 保存当前索引，避免闭包问题
    const cardTranslations = {
        zh: {
            title1: 'MSX 投研板块·麦点',
            desc1: '追踪全球热点、拆解异动信号，用更快的视角理解股市动态',
            title2: '独角兽 Pre-IPO 专区',
            desc2: '提前锁定 SpaceX、OpenAI 等未上市核心资产股权。',
            title3: '创新合约，您的未来胜利',
            desc3: '高达100倍杠杆，掌控高能交易体验！',
            title4: `圣诞拉力赛 <br />刮卡加速，瓜分 <span class="text-[#B9F736]">$80,000</span>豪礼！`,
            desc4: '上车开刮 →',
        },
        en: {
            title1: 'MSX Investment Research Section - Mpoint',
            desc1: 'Track global hot topics and analyze unusual signals to understand stock...',
            title2: 'Unicorn Pre-IPO Zone',
            desc2: 'Secure early equity in top unlisted core assets like SpaceX and OpenAI.',
            title3: 'Innovative ContractsYour Future Wins',
            desc3: 'Up to 100x leverage, control the high-energy trading experience!',
            title4: 'Santa Rally Sprint<br /> Scratch & Collect to Win <span class="text-[#B9F736]">$80,000</span>',
            desc4: 'Join the Rally →',
        },
        ja: {
            title1: 'MSX投資リサーチセクション・Mpoint',
            desc1: '世界の注目テーマと異常シグナルを追跡し、株式市場の動きをより素早く捉えます',
            title2: 'ユニコーン Pre-IPO ゾーン',
            desc2: 'SpaceX や OpenAI など、未上場の中核資産の株式をいち早く確保できます',
            title3: '革新的なコントラクト、あなたの未来の勝利',
            desc3: '最大100倍レバレッジで、高エネルギー取引体験をコントロール！',
            title4: 'サンタラリースプリント<br /> スクラッチして集めて <span class="text-[#B9F736]">$80,000</span> を獲得',
            desc4: 'ラリーに参加 →',
        },
        ko: {
            title1: 'MSX 투자 리서치 섹션 - Mpoint',
            desc1: '글로벌 핫이슈와 이상 신호를 추적해 주식 시장의 흐름을 더 빠르게 파악하세요',
            title2: '유니콘 Pre-IPO 존',
            desc2: 'SpaceX, OpenAI 등 비상장 핵심 자산의 지분을 미리 확보하세요',
            title3: '혁신적인 계약, 당신의 미래 승리',
            desc3: '최대 100배 레버리지로 고에너지 거래 경험을 제어하세요!',
            title4: '산타 랠리 스프린트<br /> 스크래치하고 모아 <span class="text-[#B9F736]">$80,000</span> 획득',
            desc4: '랠리에 참여하기 →',
        },
        es: {
            title1: 'Sección de Investigación de Inversión MSX - Mpoint',
            desc1: 'Sigue los temas globales más candentes y analiza señales inusuales para entender antes el mercado bursátil',
            title2: 'Zona Unicornio Pre-IPO',
            desc2: 'Asegura con antelación participaciones en activos clave no cotizados como SpaceX y OpenAI',
            title3: 'Contratos Innovadores, Tus Futuras Victorias',
            desc3: '¡Hasta 100x apalancamiento, controla la experiencia de trading de alta energía!',
            title4: 'Esprint de Rally Navideño<br /> Rasca y colecciona para ganar <span class="text-[#B9F736]">$80,000</span>',
            desc4: 'Únete al rally →',
        },
        pt: {
            title1: 'Seção de Pesquisa de Investimentos MSX - Mpoint',
            desc1: 'Acompanhe os temas globais em alta e analise sinais incomuns para entender mais rápido o mercado de ações',
            title2: 'Zona Unicórnio Pre-IPO',
            desc2: 'Garanta antecipadamente participação em ativos-chave não listados como SpaceX e OpenAI',
            title3: 'Contratos Inovadores, Suas Vitórias Futuras',
            desc3: 'Até 100x alavancagem, controle a experiência de trading de alta energia!',
            title4: 'Corrida de Rally de Natal<br /> Raspe e colecione para ganhar <span class="text-[#B9F736]">$80,000</span>',
            desc4: 'Junte-se ao rally →',
        },
        ru: {
            title1: 'Раздел инвестиционной аналитики MSX - Mpoint',
            desc1: 'Следите за глобальными трендами и необычными сигналами, чтобы быстрее понимать динамику фондового рынка',
            title2: 'Зона единорогов Pre-IPO',
            desc2: 'Заранее получайте доступ к долям в ключевых непубличных активах, таких как SpaceX и OpenAI',
            title3: 'Инновационные Контракты, Ваши Будущие Победы',
            desc3: 'Санта ралли спринт',
            title4: 'Черная Пятница M-кредиты Буст<br /> Стирайте и собирайте, чтобы выиграть <span class="text-[#B9F736]">$80,000</span>',
            desc4: 'Повысьте свой рейтинг и заработайте больше очков!',
        },
        zh_TW: {
            title1: 'MSX 投研板塊·麥點',
            desc1: '追蹤全球熱點、拆解異動訊號，用更快的視角理解股市動態',
            title2: '獨角獸 Pre-IPO',
            desc2: '提前鎖定 SpaceX、OpenAI 等未上市核心資產股權，歡迎大家搶先體驗！',
            title3: '創新合約，您的未來勝利',
            desc3: '高達100倍槓桿，掌控高能交易體驗！',
            title4: '聖誕拉力賽<br /> 刮卡加速，瓜分<span class="text-[#B9F736]">$80,000</span>豪禮！',
            desc4: '上車開刮→',
        },
    }

    const currentCopy = cardTranslations[i18n.language] ?? cardTranslations.en
    const showIpoBanner = Boolean(appSysConfig?.banner_preipo_show)
    const pageCount = showIpoBanner ? 2 : 1
    const pages = []

    if (showIpoBanner) {
        pages.unshift(
            <Pressable
                key="ipo"
                onPress={() => {
                    requireLogin(() => {
                        navigation.navigate('IPOPage')
                    })
                }}
                className="w-full flex-row  justify-center items-center bg-[--background-color-bg-rh]"
                style={styles.card}
            >
                <VStack className="flex-1 gap-2">
                    <AppText
                        className="text-[--color-text] font-medium"
                        style={styles.cardTitle}
                        fontFamily="medium"
                    >
                        {currentCopy.title2}
                    </AppText>
                    <AppText
                        className="text-[--color-text-weak]"
                        style={styles.cardDesc}
                        fontFamily="regular"
                        numberOfLines={2}
                        ellipsizeMode="tail"
                    >
                        {currentCopy.desc2}
                    </AppText>
                </VStack>
                <VStack style={styles.cardMedia}>
                    <IpoIcon width={proportionalScale(58)} height={proportionalVerticalScale(70)} />
                </VStack>
            </Pressable>,
        )
    }

    pages.push(
        <Pressable
            key="mpoint"
            onPress={() => {
                navigation.navigate('News')
            }}
            className="w-full flex-row justify-center items-center  bg-[--background-color-bg-rh]"
            style={styles.card}
        >
            <VStack style={styles.cardTextGroup}>
                <AppText
                    className="text-[--color-text] font-medium"
                    style={styles.cardTitle}
                    fontFamily="medium"
                >
                    {currentCopy.title1}
                </AppText>

                <AppText
                    className="text-[--color-text-weak]"
                    style={styles.cardDesc}
                    fontFamily="regular"
                    numberOfLines={2}
                    ellipsizeMode="tail"
                >
                    {currentCopy.desc1}
                </AppText>
            </VStack>
            <VStack style={styles.cardMedia}>
                <MpointIcon size={proportionalScale(66)} />
            </VStack>
        </Pressable>,
    )

    useEffect(() => {
        const task = InteractionManager.runAfterInteractions(() => {
            if (navigationRef.isReady() && typeof navigationRef.preload === 'function') {
                navigationRef.preload('IPOPage')
            }
            webviewControl.preload('ipo')
        })

        return () => {
            task.cancel?.()
        }
    }, [])

    useEffect(() => {
        currentIndexRef.current = Math.min(currentIndexRef.current, pageCount - 1)
        setActivePage((prev) => Math.min(prev, pageCount - 1))

        if (pageCount <= 1 && pagerTimerRef.current) {
            clearInterval(pagerTimerRef.current)
            pagerTimerRef.current = null
        }
    }, [pageCount])

    const goToNextPage = useCallback(() => {
        if (pageCount <= 1) return

        const next = (currentIndexRef.current + 1) % pageCount
        // set native pager
        if (pagerRef.current && typeof pagerRef.current.setPage === 'function') {
            try {
                pagerRef.current.setPage(next)
            } catch (e) {
                // 有时 ref 的类型差异，可兼容调用
                if (pagerRef.current && pagerRef.current.setPageWithoutAnimation) {
                    pagerRef.current.setPageWithoutAnimation(next)
                }
            }
        }
        currentIndexRef.current = next
        setActivePage(next)
    }, [pageCount])

    const startAutoPlay = useCallback(() => {
        // 防止重复创建
        if (pageCount <= 1) return
        if (pagerTimerRef.current) return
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
        // 用于用户交互后暂停 autoplay，并在 PAUSE_AFTER_INTERACTION_MS 后恢复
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

    // 当页面聚焦/失焦时启动或停止 autoplay
    useEffect(() => {
        if (isFocused) {
            startAutoPlay()
        } else {
            stopAutoPlay()
        }
        return () => {
            // Cleanup when effect re-runs
            stopAutoPlay()
        }
    }, [isFocused, startAutoPlay, stopAutoPlay])

    // 在组件卸载时清理定时器
    useEffect(() => {
        return () => {
            stopAutoPlay()
        }
    }, [stopAutoPlay])

    // onPageSelected event: 更新当前索引，并短暂停 autoplay
    const onPageSelected = (e) => {
        const idx = e.nativeEvent.position
        currentIndexRef.current = idx
        setActivePage(idx)
        // 用户手动切换时暂停并稍后恢复
        pauseAndResumeLater()
    }

    // 触摸开始时也暂停 autoplay，触摸结束后延迟恢复（提高交互体验）
    const onPageTouchStart = () => {
        // 直接暂停
        if (pagerTimerRef.current) {
            clearInterval(pagerTimerRef.current)
            pagerTimerRef.current = null
        }
        // 也清除 resume timer，避免重复
        if (resumeTimerRef.current) {
            clearTimeout(resumeTimerRef.current)
            resumeTimerRef.current = null
        }
    }
    const onPageTouchEnd = () => {
        // 触摸结束后延迟恢复
        if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current)
        resumeTimerRef.current = setTimeout(() => {
            startAutoPlay()
            resumeTimerRef.current = null
        }, PAUSE_AFTER_INTERACTION_MS)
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
