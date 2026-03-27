import { useEffect, useCallback, useRef } from 'react'
import { Image } from 'expo-image'
import { useTranslation } from 'react-i18next'
import { Text, TouchableOpacity, StyleSheet } from 'react-native'
import { VStack } from '@/components/ui'
import homeAD1 from '@/assets/images/homeImgs/home_maidian.png'
import homeAD2 from '@/assets/images/homeImgs/home_v2_04.png'
import PagerView from 'react-native-pager-view'
import { useIsFocused } from '@react-navigation/native'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const styles = StyleSheet.create({
    pager: {
        width: '100%',
        height: proportionalVerticalScale(132),
        marginTop: proportionalVerticalScale(28),
    },
    card: {
        paddingHorizontal: proportionalScale(18),
        borderRadius: proportionalScale(18),
    },
    cardTitle: {
        fontSize: proportionalFontScale(15),
        lineHeight: proportionalFontScale(20),
    },
    cardDesc: {
        marginTop: proportionalVerticalScale(8),
        fontSize: proportionalFontScale(13),
        lineHeight: proportionalFontScale(18),
    },
    cardMedia: {
        width: proportionalScale(90),
        height: proportionalVerticalScale(90),
    },
    pageIndex: {
        position: 'absolute',
        top: -proportionalVerticalScale(8),
        right: -proportionalScale(2),
        fontSize: proportionalFontScale(13),
        lineHeight: proportionalFontScale(18),
    },
    cardTextGroup: {
        flex: 1,
        gap: proportionalVerticalScale(4),
    },
})

const HomeSwiper = ({ navigation }) => {
    const { t, i18n } = useTranslation()
    const isFocused = useIsFocused()
    const pagerRef = useRef(null)

    // ---- 新增 autoplay 管理相关 refs / state ----
    const PAGE_COUNT = 2
    const AUTOPLAY_MS = 4000 // 自动翻页间隔
    const PAUSE_AFTER_INTERACTION_MS = 5000 // 用户交互后延迟恢复 autoplay

    const pagerTimerRef = useRef(null) // interval id for autoplay
    const resumeTimerRef = useRef(null) // timeout id that restarts autoplay after interaction
    const currentIndexRef = useRef(0) // 保存当前索引，避免闭包问题
    const cardTranslations = {
        zh: {
            title1: 'MSX 已全面升级域名至<b style="text-decoration: underline;">msx.com</b>',
            desc1: '更少的输入，更多的交易！',
            title2: 'Trade or Treat！万圣猎糖季赢取$50,000奖池',
            desc2: '交易&打卡参与抽奖！',
            title3: '创新合约，您的未来胜利',
            desc3: '高达100倍杠杆，掌控高能交易体验！',
            title4: `圣诞拉力赛 <br />刮卡加速，瓜分 <span class="text-[#B9F736]">$80,000</span>豪礼！`,
            desc4: '上车开刮 →',
        },
        en: {
            title1: 'MSX has fully upgraded its domain to <b style="text-decoration: underline;">msx.com</b>',
            desc1: 'less typing , more trading!',
            title2: 'Trade or Treat！Halloween Candy HuntShare of $50,000',
            desc2: 'Trade & Get Lucky Draw Chance',
            title3: 'Innovative ContractsYour Future Wins',
            desc3: 'Up to 100x leverage, control the high-energy trading experience!',
            title4: 'Santa Rally Sprint<br /> Scratch & Collect to Win <span class="text-[#B9F736]">$80,000</span>',
            desc4: 'Join the Rally →',
        },
        ja: {
            title1: 'MSX はドメインを<b style="text-decoration: underline;">msx.com</b>に完全アップグレードしました',
            desc1: 'タイピングを減らし、取引を増やそう！',
            title2: 'Trade or Treat！ハロウィンキャンディハント、総額 $50,000 をシェア',
            desc2: '取引して抽選チャンスを獲得',
            title3: '革新的なコントラクト、あなたの未来の勝利',
            desc3: '最大100倍レバレッジで、高エネルギー取引体験をコントロール！',
            title4: 'サンタラリースプリント<br /> スクラッチして集めて <span class="text-[#B9F736]">$80,000</span> を獲得',
            desc4: 'ラリーに参加 →',
        },
        ko: {
            title1: 'MSX 가 도메인을 <b style="text-decoration: underline;">msx.com</b>으로 완전 업그레이드했습니다',
            desc1: '적은 타이핑, 더 많은 거래!',
            title2: 'Trade or Treat! 할로윈 캔디 헌트 — $50,000 공유',
            desc2: '거래하고 럭키 드로우 기회 얻기',
            title3: '혁신적인 계약, 당신의 미래 승리',
            desc3: '최대 100배 레버리지로 고에너지 거래 경험을 제어하세요!',
            title4: '산타 랠리 스프린트<br /> 스크래치하고 모아 <span class="text-[#B9F736]">$80,000</span> 획득',
            desc4: '랠리에 참여하기 →',
        },
        es: {
            title1: 'MSX ha actualizado completamente su dominio a <b style="text-decoration: underline;">msx.com</b>',
            desc1: '¡menos escritura, más trading!',
            title2: '¡Trade or Treat! Búsqueda de Dulces de Halloween — Participa por $50,000',
            desc2: 'Opera y obtén la oportunidad de un sorteo',
            title3: 'Contratos Innovadores, Tus Futuras Victorias',
            desc3: '¡Hasta 100x apalancamiento, controla la experiencia de trading de alta energía!',
            title4: 'Esprint de Rally Navideño<br /> Rasca y colecciona para ganar <span class="text-[#B9F736]">$80,000</span>',
            desc4: 'Únete al rally →',
        },
        pt: {
            title1: 'MSX atualizou completamente seu domínio para <b style="text-decoration: underline;">msx.com</b>',
            desc1: 'menos digitação, mais negociação!',
            title2: 'Trade or Treat! Caça aos Doces de Halloween — Participe por $50,000',
            desc2: 'Negocie e ganhe a chance de sorteio',
            title3: 'Contratos Inovadores, Suas Vitórias Futuras',
            desc3: 'Até 100x alavancagem, controle a experiência de trading de alta energia!',
            title4: 'Corrida de Rally de Natal<br /> Raspe e colecione para ganhar <span class="text-[#B9F736]">$80,000</span>',
            desc4: 'Junte-se ao rally →',
        },
        ru: {
            title1: 'MSX полностью обновил свой домен до <b style="text-decoration: underline;">msx.com</b>',
            desc1: 'меньше печати, больше торговли!',
            title2: 'Trade or Treat! Охота за хэллоуинскими конфетами — Доля $50,000',
            desc2: 'Торгуйте и получите шанс участвовать в розыгрыше',
            title3: 'Инновационные Контракты, Ваши Будущие Победы',
            desc3: 'Санта ралли спринт',
            title4: 'Черная Пятница M-кредиты Буст<br /> Стирайте и собирайте, чтобы выиграть <span class="text-[#B9F736]">$80,000</span>',
            desc4: 'Повысьте свой рейтинг и заработайте больше очков!',
        },
        zh_TW: {
            title1: 'MSX 已全面升級域名至<b style="text-decoration: underline;">msx.com</b>',
            desc1: '更少的輸入，更多的交易！',
            title2: 'Trade or Treat！萬聖節糖果狩獵，分享 $50,000',
            desc2: '交易並獲得抽獎機會',
            title3: '創新合約，您的未來勝利',
            desc3: '高達100倍槓桿，掌控高能交易體驗！',
            title4: '聖誕拉力賽<br /> 刮卡加速，瓜分<span class="text-[#B9F736]">$80,000</span>豪禮！',
            desc4: '上車開刮→',
        },
    }

    const currentCopy = cardTranslations[i18n.language] ?? cardTranslations.en

    const goToNextPage = useCallback(() => {
        const next = (currentIndexRef.current + 1) % PAGE_COUNT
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
    }, [PAGE_COUNT])

    const startAutoPlay = useCallback(() => {
        // 防止重复创建
        if (pagerTimerRef.current) return
        pagerTimerRef.current = setInterval(() => {
            goToNextPage()
        }, AUTOPLAY_MS)
    }, [goToNextPage])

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
        <PagerView
            ref={pagerRef}
            style={styles.pager}
            initialPage={0}
            onPageSelected={onPageSelected}
            onTouchStart={onPageTouchStart}
            onTouchEnd={onPageTouchEnd}
        >
            <TouchableOpacity
                onPress={() => {
                    navigation.navigate('News')
                }}
                className="w-full flex-row border justify-center items-center border-[--color-border-line] bg-[--color-background-primary50]"
                style={styles.card}
            >
                <VStack style={styles.cardTextGroup}>
                    <Text className="text-[--color-text] font-medium" style={styles.cardTitle}>
                        {t('stonks_invest_simple')}
                    </Text>
                    <Text className="text-[--color-text] font-medium" style={styles.cardTitle}>
                        {t('stonks_msx_research_section')}
                    </Text>
                    <Text className="text-[--color-text-weak]" style={styles.cardDesc}>
                        {t('stonks_capture_opportunity')}
                    </Text>
                </VStack>
                <VStack>
                    <Image source={homeAD1} style={styles.cardMedia} contentFit="contain" />
                    {/* <Text className="text-[--color-text]" style={styles.pageIndex}>
                        1<Text className="text-[--color-text-subtle-weak]">/2</Text>
                    </Text> */}
                </VStack>
            </TouchableOpacity>
            {/* <TouchableOpacity
                onPress={() => {
                    navigation.navigate('ContractPage')
                }}
                className="w-full flex-row border justify-center items-center border-[--color-border-line] bg-[--color-background-primary50]"
                style={styles.card}
            >
                <VStack className="flex-1 gap-2">
                    <Text className="text-[--color-text] font-medium" style={styles.cardTitle}>
                        {currentCopy.title3}
                    </Text>
                    <Text className="text-[--color-text-weak]" style={styles.cardDesc}>
                        {currentCopy.desc3}
                    </Text>
                </VStack>
                <VStack>
                    <Image source={homeAD2} style={styles.cardMedia} contentFit="contain" />
                    <Text className="text-[--color-text]" style={styles.pageIndex}>
                        2<Text className="text-[--color-text-subtle-weak]">/2</Text>
                    </Text>
                </VStack>
            </TouchableOpacity> */}
        </PagerView>
    )
}
export default HomeSwiper
