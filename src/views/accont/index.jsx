/**
 * AccountPage - 资产账户页
 *
 * 滚动架构说明：
 *  整页使用单一 FlatList 作为滚动容器，将所有内容"拍平"成数据项：
 *
 *  ListHeaderComponent  → 资产卡片 + 操作按钮 + 账户分布 + 分割线（随列表滚动）
 *  data[0]  tabBar      → Tab 条，配合 stickyHeaderIndices={[0]} 吸顶
 *  data[1]  subTabs     → 现货 / 合约 切换芯片（仅持仓 Tab 时存在）
 *  data[2+] items       → 持仓卡片 / 空状态 / 交易历史
 *
 *  好处：
 *  1. Tab 条原生吸顶，无需手动监听 onScroll
 *  2. 切换 Tab 只是替换 data 数组，FlatList 天然处理高度变化，无跳动
 *  3. minHeight 保证内容不足一屏时依然可以滚动触发吸顶
 */
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { View, FlatList, Pressable, StyleSheet, Dimensions, ActivityIndicator } from 'react-native'
import SkeletonLoading from 'expo-skeleton-loading'
import AppText from '@/components/AppText'
import { useTranslation } from 'react-i18next'
import {
    RechargeRecordIcon,
    WithdrawalRecordIcon,
    TransferRecordIcon,
    HistoryIcon2,
} from '@/assets/icon'
import { useDispatch, useSelector } from 'react-redux'
import { setUserType as setUserTypeAction } from '@/store/slices/userslices'
import { formatNumber, formatNumberWithCommasFixed2 } from '@/utils/utils'
import { RWAStock, RWAContract } from './components/PortfolioScreen'
import UnrealizedPnlExplainModal from './components/UnrealizedPnlExplainModal'
import CostPriceExplainModal from './components/CostPriceExplainModal'
import AccountHistoryPickerSheet from './components/AccountHistoryPickerSheet'
import ShareModal from '@/components/ShareModal'
import TradeHistoryScreen from './components/TradeHistoryScreen'
import { useIsFocused } from '@react-navigation/native'
import AssetBalanceCard from './components/AssetBalanceCard'
import RecentRechargeStatus from './components/RecentRechargeStatus'
import { TopTabsBar } from '@/components/Toptabs'
import { xcardRechargeRate } from '@/api/xcard'
import HomeFloatingResource from '@/features/resource-position/components/HomeFloatingResource'
import useResourcePopup from '@/features/resource-position/hooks/useResourcePopup'
import { RESOURCE_PAGE } from '@/features/resource-position/constants'
import { getUserType } from '@/api/auth'
import CardBindingPop from './components/CardBindingPop'
import NotYetOpen from '@/components/NotYetOpen'
import { proportStyles } from '@/styles/proportStyles'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import { usePortfolioData } from './hooks/usePortfolioData'
import { scale, verticalScale } from '@/utils/size-matters'
import { getIpoMyAsset } from '@/api/ipo'
import Blurred3DBadge from '@/components/Blurred3DImage'

// 屏幕高度：用于 contentContainerStyle minHeight，保证内容不足时可滚动
const { height: SCREEN_HEIGHT } = Dimensions.get('window')

// 请求被 PendingQueen 取消时 promise 永不 settle（request.js 里 `return new Promise(() => {})`），
// 等接口的地方必须自带超时，否则按钮会一直转圈
const withTimeout = (promise, ms) =>
    Promise.race([promise, new Promise((resolve) => setTimeout(resolve, ms))])

const normalizeUserType = (value) =>
    value === undefined || value === null || value === '' ? null : Number(value)

// 子 Tab 芯片样式（与 PortfolioScreen 保持一致）
const styles = StyleSheet.create({
    tabChip: {
        borderRadius: scale(100),
        minHeight: verticalScale(30),
        paddingHorizontal: scale(12),
    },
})

// FlatList keyExtractor — 稳定引用，避免每次 render 创建新函数
const keyExtractor = (item) => item.key

// FlatList contentContainerStyle — 模块级常量，避免每次 render 创建新对象
// minHeight 保证内容不足一屏时依然可以滚动，让 tabBar 能触发吸顶
const flatListContentStyle = { paddingBottom: 20, minHeight: SCREEN_HEIGHT }

// 空操作占位 — 供尚未实现的回调使用，避免每次 render 创建内联箭头函数
const noop = () => {}

const PORTFOLIO_SKELETON_ROWS = 5
const IPO_PAGE_SIZE = 1000
const IPO_POLL_INTERVAL_MS = 8000
const IPO_STATUS_LABEL_KEYS = {
    1: 'ipo_tab_pending',
    2: 'ipo_card_subscribing',
    3: 'ipo_tab_locked',
    4: 'ipo_tab_redeemable',
    5: 'ipo_tab_ended',
}

const formatIpoUsd = (value) => {
    if (value === null || value === undefined || value === '') return '--'
    return `${formatNumber(value)} USD`
}

const formatIpoDollar = (value) => {
    if (value === null || value === undefined || value === '') return '--'
    return `$${formatNumberWithCommasFixed2(value, '--', 2)}`
}

const formatIpoUsdtPrice = (value) => {
    if (value === null || value === undefined || value === '') return '--'
    return `${formatNumberWithCommasFixed2(value, '--', 2)} (USDT)`
}

const formatIpoQuantity = (value) => {
    if (value === null || value === undefined || value === '') return '--'
    return formatNumber(value)
}

const formatIpoPnlAmount = (pnl) => {
    const pnlNumber = Number(pnl)

    if (!Number.isFinite(pnlNumber)) {
        return '--'
    }

    return formatIpoUsd(Math.abs(pnlNumber))
}

const formatIpoPnlRate = (pnlRate) => {
    const pnlRateNumber = Number(pnlRate)

    if (!Number.isFinite(pnlRateNumber)) {
        return '--'
    }

    const ratePrefix = pnlRateNumber > 0 ? '+' : ''

    return `${ratePrefix}${formatNumber(pnlRateNumber)}%`
}

/** 现货 / 合约持仓行骨架（与 RWA 卡片行高大致一致） */
function HoldingsRowSkeleton() {
    const theme = useSelector((state) => state.user.theme)
    const background = theme === 'light' ? '#d9d9d9' : '#555555'
    const highlight = theme === 'light' ? '#ffffff' : '#666666'
    return (
        <SkeletonLoading background={background} highlight={highlight}>
            <View
                className="flex-row items-center border-b border-[--color-border-header]"
                style={[proportStyles.pb16, proportStyles.mb16, proportStyles.gap8]}
            >
                <View
                    className="rounded-full bg-[--color-background-primary100]"
                    style={{ width: scale(38), height: scale(38) }}
                />
                <View className="flex-col flex-1" style={proportStyles.gap8}>
                    <View
                        className="rounded bg-[--color-background-primary100]"
                        style={{ height: verticalScale(14), width: '55%' }}
                    />
                    <View
                        className="rounded bg-[--color-background-primary100]"
                        style={{ height: verticalScale(12), width: '38%' }}
                    />
                </View>
            </View>
        </SkeletonLoading>
    )
}

function PreIpoCard({ item, t, isLast }) {
    const { priceColorConfig } = useSelector((state) => state.user)
    const pnlRateNumber = Number(item?.pnlRate)
    const statusColorClassName =
        item?.status === 4
            ? 'text-[#55B813]'
            : item?.status === 3
              ? 'text-[--color-text-warning]'
              : item?.status !== 5
                ? 'text-[--color-text]'
                : 'text-[--color-text-subtle]'
    const pnlRateColor =
        pnlRateNumber > 0
            ? priceColorConfig?.upColor || '#00C805'
            : pnlRateNumber < 0
              ? priceColorConfig?.downColor || '#FF5000'
              : undefined

    return (
        <View
            className={`${isLast ? '' : 'border-b border-[--color-border-header]'}`}
            style={[proportStyles.pb20, isLast ? null : proportStyles.mb20]}
        >
            <View className="flex-row items-center justify-between" style={proportStyles.mb16}>
                <View className="flex-row items-center flex-1 min-w-0" style={proportStyles.gap8}>
                    <Blurred3DBadge
                        src={item?.icons || item?.icon || null}
                        symbol={item?.name || 'Pre-IPO'}
                        containerSize={scale(30)}
                        size={scale(30)}
                        circular
                    />
                    <View className="flex-1 min-w-0">
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text]"
                            style={proportStyles.fs14}
                            numberOfLines={1}
                            ellipsizeMode="tail"
                        >
                            {item?.name || '--'}
                        </AppText>
                    </View>
                </View>
                <AppText
                    fontFamily="medium"
                    className={statusColorClassName}
                    style={proportStyles.fs12}
                >
                    {t(IPO_STATUS_LABEL_KEYS[item?.status] || 'ipo_tab_pending')}
                </AppText>
            </View>

            <View className="flex-row items-start justify-between" style={proportStyles.mb16}>
                <View className="flex-col flex-1" style={proportStyles.gap4}>
                    <AppText className="text-[--color-text-subtle]" style={proportStyles.fs12}>
                        {t('commonall_colheader_title_amount')}
                    </AppText>
                    <AppText
                        className="text-[--color-text]"
                        fontFamily="medium"
                        style={proportStyles.fs14}
                        useFontForAllLanguages
                    >
                        {formatIpoQuantity(item?.buyVolTotal)}
                    </AppText>
                </View>
                <View className="flex-col items-end flex-1" style={proportStyles.gap4}>
                    <AppText className="text-[--color-text-subtle]" style={proportStyles.fs12}>
                        {t('stonks_unrealized_profit_loss')}
                    </AppText>
                    <View className="flex-row items-center" style={proportStyles.gap4}>
                        <AppText
                            className="text-[--color-text]"
                            fontFamily="medium"
                            style={proportStyles.fs14}
                            useFontForAllLanguages
                        >
                            {formatIpoPnlAmount(item?.pnl)}
                        </AppText>
                        <AppText
                            className={pnlRateColor ? '' : 'text-[--color-text]'}
                            fontFamily="medium"
                            style={[
                                proportStyles.fs14,
                                pnlRateColor ? { color: pnlRateColor } : null,
                            ]}
                            useFontForAllLanguages
                        >
                            ({formatIpoPnlRate(item?.pnlRate)})
                        </AppText>
                    </View>
                </View>
            </View>

            <View className="flex-row items-start justify-between" style={proportStyles.mb16}>
                <View className="flex-col flex-1" style={proportStyles.gap4}>
                    <AppText className="text-[--color-text-subtle]" style={proportStyles.fs12}>
                        {t('ipo_ransom_latest_price')}
                    </AppText>
                    <AppText
                        className="text-[--color-text]"
                        fontFamily="medium"
                        style={proportStyles.fs14}
                        useFontForAllLanguages
                    >
                        {formatIpoUsdtPrice(item?.nowPrice)}
                    </AppText>
                </View>
                <View className="flex-col items-end flex-1" style={proportStyles.gap4}>
                    <AppText className="text-[--color-text-subtle]" style={proportStyles.fs12}>
                        {t('stonks_cost_price')}
                    </AppText>
                    <AppText
                        className="text-[--color-text]"
                        fontFamily="medium"
                        style={proportStyles.fs14}
                        useFontForAllLanguages
                    >
                        {formatIpoDollar(item?.price)}
                    </AppText>
                </View>
            </View>

            <View className="flex-row items-start justify-between">
                <View className="flex-col flex-1" style={proportStyles.gap4}>
                    <AppText className="text-[--color-text-subtle]" style={proportStyles.fs12}>
                        {t('ipo_ransom_valuation_fee')}
                    </AppText>
                    <AppText
                        className="text-[--color-text]"
                        fontFamily="medium"
                        style={proportStyles.fs14}
                        useFontForAllLanguages
                    >
                        {formatIpoQuantity(item?.nowValuation)}
                    </AppText>
                </View>
                <View className="flex-col items-end flex-1" style={proportStyles.gap4}>
                    <AppText className="text-[--color-text-subtle]" style={proportStyles.fs12}>
                        {t('ipo_detail_investment_cost')}
                    </AppText>
                    <AppText
                        className="text-[--color-text]"
                        fontFamily="medium"
                        style={proportStyles.fs14}
                        useFontForAllLanguages
                    >
                        {formatIpoUsd(item?.valuation)}
                    </AppText>
                </View>
            </View>
        </View>
    )
}

// ─────────────────────────────────────────────────────────────
// 账户分布卡片（资金账户 + 交易账户余额）
// ─────────────────────────────────────────────────────────────
const MarginBalanceCard = ({ navigation, snapshotData }) => {
    const showBalance = useSelector((state) => state.user.showBalance)
    const { t } = useTranslation()
    const transferInfo = snapshotData || {}

    // 页面聚焦时重新拉取划转信息
    /*
        // getTransferInfo()
        //     .then((res) => {
        //         console.log('res.data>>>>>>>>>>>>', res.data)
        //         setTransferInfo(res.data)
        //     })
        //     .catch((err) => {
        //         console.log('获取划转信息失败', err)
        //     })
        assetSnapshot()
            .then((res) => {
                setTransferInfo(res.data)
            })
            .catch((err) => {
                console.log('获取资产信息失败', err)
            })
    */

    return (
        <View className="flex-col" style={proportStyles.gap16}>
            <View className="flex-row justify-between">
                <AppText
                    fontFamily="medium"
                    className="text-[--color-text] font-[600] leading-normal"
                    style={proportStyles.fontSize17}
                >
                    {t('account_asset_account_distribution')}
                </AppText>
            </View>
            <View className="flex-row bg-[--bg-color] gap-3">
                {/* 资金账户余额 */}
                <Pressable
                    onPress={() => navigation.navigate('FundingAccount')}
                    className="flex-1 flex-col bg-[--background-color-bg-rh]"
                    style={[proportStyles.p12, proportStyles.br8]}
                >
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text-subtle] font-[400] leading-normal"
                        style={proportStyles.fontSize12}
                    >
                        {t('xcard_funding_account')}
                    </AppText>
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text] font-[500] leading-normal"
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.5}
                        style={proportStyles.fontSize20}
                        useFontForAllLanguages
                    >
                        {showBalance
                            ? '***'
                            : Number.isFinite(Number(transferInfo?.fundAcctBal))
                              ? '$' + formatNumberWithCommasFixed2(transferInfo.fundAcctBal, '0.00')
                              : '0'}
                    </AppText>
                </Pressable>
                {/* 交易账户余额 */}
                <Pressable
                    onPress={() => navigation.navigate('TradingAccount')}
                    className="flex-1 flex-col bg-[--background-color-bg-rh]"
                    style={[proportStyles.p12, proportStyles.br8]}
                >
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text-subtle] font-[400] leading-normal"
                        style={proportStyles.fontSize12}
                    >
                        {t('account_asset_trading_account')}
                    </AppText>
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text] font-[500] leading-normal"
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.5}
                        style={proportStyles.fontSize20}
                        useFontForAllLanguages
                    >
                        {showBalance
                            ? '***'
                            : Number.isFinite(Number(transferInfo?.tradeAcctBal))
                              ? '$' +
                                formatNumberWithCommasFixed2(transferInfo.tradeAcctBal, '0.00')
                              : '0'}
                    </AppText>
                </Pressable>
            </View>
        </View>
    )
}

// ─────────────────────────────────────────────────────────────
// 主页面
// ─────────────────────────────────────────────────────────────
export default function AccountPage({ route, navigation }) {
    // 站内资源位弹窗（资产页）
    useResourcePopup(RESOURCE_PAGE.ASSETS)
    const [activeTab, setActiveTab] = useState(0)
    const [activeInvestTab, setActiveInvestTab] = useState(0) // 0现货 1合约 2 Pre-IPO
    const [ipoList, setIpoList] = useState([])
    const [ipoLoading, setIpoLoading] = useState(false)
    const [ipoInited, setIpoInited] = useState(false)
    const dispatch = useDispatch()
    const userInfo = useSelector((state) => state.user.userInfo)
    // store 在登录/首页会写入；user slice 已 persist，断网时可回退到上次结果
    const userTypeFromStore = useSelector((state) => state.user.userType)
    const userTypeRaw =
        userTypeFromStore != null && typeof userTypeFromStore === 'object'
            ? userTypeFromStore?.userType
            : userTypeFromStore
    const userType = normalizeUserType(userTypeRaw)

    const isUserRechageRef = useRef(null)
    // 本次聚焦拉到的用户类型 + 对应的请求，点充值时若还没回来就等它（与首页 HomeHead 一致）
    const depositUserTypeRef = useRef(userType)
    const depositGateRef = useRef(null)
    const [depositChecking, setDepositChecking] = useState(false)
    const shareModalRef = useRef(null)
    const handleShare = useCallback((data) => {
        shareModalRef.current?.open(data)
    }, [])
    const [notYetOpenSheet, setNotYetOpenSheet] = useState({ visible: false, presentKey: 0 })
    const [bindCardPopVisible, setBindCardPopVisible] = useState(false)
    const [bindCardPresentKey, setBindCardPresentKey] = useState(0)
    const [bindcardcontent, setBindcardcontent] = useState('xcard_bind_card_before_recharge')
    const [unrealizedPnlExplainOpen, setUnrealizedPnlExplainOpen] = useState(false)
    const [costPriceExplainOpen, setCostPriceExplainOpen] = useState(false)
    const [historyPickerOpen, setHistoryPickerOpen] = useState(false)
    const openUnrealizedPnlExplain = useCallback(() => setUnrealizedPnlExplainOpen(true), [])
    const openCostPriceExplain = useCallback(() => setCostPriceExplainOpen(true), [])

    const { t } = useTranslation()
    const isFocused = useIsFocused()

    // 持仓数据及子 Tab 状态（现货 / 合约），逻辑已抽离至 usePortfolioData
    const {
        spotPositions,
        contractPositions,
        setActiveSubTab,
        spotHasFetched,
        contractHasFetched,
        // 头部资产卡和账户分布共用这里的快照数据。
        assetSnapshotData,
    } = usePortfolioData(activeTab === 0 && activeInvestTab <= 1)

    // Tab 标题
    const topTab = useMemo(() => [t('account_investment')], [t])
    // 子 Tab 标题：现货 / 合约 / Pre-IPO
    const investTabLabels = useMemo(
        () => [t('dela_spot'), t('tab_bar_text_contract'), 'Pre-IPO'],
        [t],
    )

    const handleInvestmentTabChange = useCallback(
        (index) => {
            setActiveInvestTab(index)
            if (index <= 1) {
                setActiveSubTab(index)
            }
        },
        [setActiveSubTab],
    )

    const fetchIpoList = useCallback(async () => {
        try {
            const res = await getIpoMyAsset({
                pageIndex: 1,
                pageSize: IPO_PAGE_SIZE,
            })
            const successCode = res?.code ?? res?.extra?.code
            if (successCode === 0) {
                setIpoList(Array.isArray(res?.data?.list) ? res.data.list : [])
            } else {
                setIpoList([])
            }
        } catch (err) {
            setIpoList([])
        } finally {
            setIpoInited(true)
            setIpoLoading(false)
        }
    }, [])

    useEffect(() => {
        if (!isFocused || activeTab !== 0 || activeInvestTab !== 2) return
        fetchIpoList()
        const timer = setInterval(fetchIpoList, IPO_POLL_INTERVAL_MS)
        return () => clearInterval(timer)
    }, [activeInvestTab, activeTab, fetchIpoList, isFocused])

    // store 已有值时同步到 ref，断网点充值/划转也能用上次类型做门禁
    useEffect(() => {
        if (userType != null) {
            depositUserTypeRef.current = userType
        }
    }, [userType])

    // 获取用户来源（老用户 / xcard 用户），用于控制充值入口逻辑
    const loadDepositGate = useCallback(() => {
        const typeReq = !userInfo?.email
            ? Promise.resolve()
            : getUserType({ email: userInfo.email })
                  .then((res) => {
                      if (res?.extra?.code !== 0) return
                      depositUserTypeRef.current = res.data?.userType ?? null
                      // 同步回 store，资金/交易账户页读同一份
                      dispatch(setUserTypeAction(res.data))
                  })
                  .catch((err) => {
                      console.log('获取用户来源失败', err)
                  })

        const rateReq = xcardRechargeRate()
            .then((res) => {
                isUserRechageRef.current = res.data?.hasBindCard
            })
            .catch(() => {
                isUserRechageRef.current = null
            })

        const gate = Promise.all([typeReq, rateReq]).then(() => {})
        depositGateRef.current = gate
        return gate
    }, [dispatch, userInfo?.email])

    useEffect(() => {
        if (!isFocused) return
        loadDepositGate()
    }, [isFocused, loadDepositGate])

    // 不y要在这里dispatch  会刷新子组件
    // const handleBalanceTips = useCallback(() => {
    //     dispatch(setShowBalance(!showBalance))
    // }, [dispatch, showBalance])

    // ─────────────────────────────────────────────────────────
    // FlatList 数据源
    //
    // 将页面内容拍平为一维数组：
    //   index 0 → tabBar（stickyHeaderIndices={[0]} 配置此项吸顶）
    //   index 1 → subTabs（仅持仓 Tab 存在）
    //   index 2+ → 实际列表项 / 空状态 / 交易历史
    //
    // 切换 Tab 或子 Tab 时整体替换 data，FlatList 自动处理高度，
    // 彻底消除之前 ScrollView 方案中切换时容器高度跳动的问题。
    // ─────────────────────────────────────────────────────────
    const flatListData = useMemo(() => {
        const items = []

        // ① Tab 条（固定在 index 0，供 stickyHeaderIndices 吸顶）
        items.push({ type: 'tabBar', key: 'tabBar' })

        if (activeTab === 0) {
            // ② 子 Tab 条（现货 / 合约 / Pre-IPO 切换）
            items.push({ type: 'subTabs', key: 'subTabs' })

            if (activeInvestTab === 0 || activeInvestTab === 1) {
                const list = activeInvestTab === 0 ? spotPositions : contractPositions
                const itemType = activeInvestTab === 0 ? 'spot' : 'contract'
                const hasFetched = activeInvestTab === 0 ? spotHasFetched : contractHasFetched

                if (!hasFetched && list.length === 0) {
                    for (let i = 0; i < PORTFOLIO_SKELETON_ROWS; i += 1) {
                        items.push({ type: 'skeletonPortfolio', key: `sk-${itemType}-${i}` })
                    }
                } else if (list.length === 0) {
                    // ③a 持仓为空时显示空状态
                    items.push({ type: 'empty', key: 'empty' })
                } else {
                    // ③b/c 现货或合约持仓卡片（结构相同，type 区分渲染组件）
                    list.forEach((item, i) =>
                        items.push({
                            type: itemType,
                            key: `${itemType}-${item.symbol}-${i}`,
                            data: item,
                            isLast: i === list.length - 1,
                        }),
                    )
                }
            } else if (activeInvestTab === 2) {
                if (!ipoInited && ipoList.length === 0) {
                    for (let i = 0; i < PORTFOLIO_SKELETON_ROWS; i += 1) {
                        items.push({ type: 'skeletonPortfolio', key: `sk-ipo-${i}` })
                    }
                } else if (!ipoLoading && ipoList.length === 0) {
                    items.push({ type: 'empty', key: 'empty-ipo', customTextKey: 'ipo_no_data' })
                } else {
                    ipoList.forEach((item, i) =>
                        items.push({
                            type: 'preIpo',
                            key: `pre-ipo-${item?.id || i}`,
                            data: item,
                            isLast: i === ipoList.length - 1,
                        }),
                    )
                }
            }
        } else if (activeTab === 1) {
            // ② 交易历史（整块组件，单条数据）
            items.push({ type: 'tradeHistory', key: 'tradeHistory' })
        }

        return items
    }, [
        activeTab,
        activeInvestTab,
        spotPositions,
        contractPositions,
        spotHasFetched,
        contractHasFetched,
        ipoInited,
        ipoList,
        ipoLoading,
    ])

    /**
     * 渲染各类型行
     * 使用 useCallback 避免 FlatList 因函数引用变化重绘已渲染的行
     */
    const renderItem = useCallback(
        ({ item }) => {
            const content = (() => {
                switch (item.type) {
                    // ── Tab 条（吸顶行）
                    case 'tabBar':
                        return (
                            // bg 颜色覆盖：滚动时遮住下方内容，保持视觉干净
                            <View className="bg-[--bg-color]">
                                <TopTabsBar
                                    tabs={topTab}
                                    activeIndex={activeTab}
                                    onChange={setActiveTab}
                                    underLine={false}
                                    paddingBottom={1}
                                />
                            </View>
                        )

                    // ── 现货 / 合约 切换芯片
                    case 'subTabs':
                        return (
                            <View
                                className="flex-row gap-[10px]"
                                style={[proportStyles.mt16, proportStyles.mb20]}
                            >
                                {investTabLabels.map((label, index) => (
                                    <Pressable
                                        key={index}
                                        onPress={() => handleInvestmentTabChange(index)}
                                        style={styles.tabChip}
                                        className={`${
                                            activeInvestTab === index
                                                ? 'bg-[--color-border-line]'
                                                : ''
                                        } items-center justify-center`}
                                    >
                                        <AppText
                                            fontFamily="medium"
                                            style={proportStyles.fontSize13}
                                            className="font-[500] text-[--color-text] text-center"
                                        >
                                            {label}
                                        </AppText>
                                    </Pressable>
                                ))}
                            </View>
                        )

                    // ── 现货持仓卡片
                    case 'spot':
                        return (
                            <RWAStock
                                item={item.data}
                                isLast={item.isLast}
                                onUnrealizedPnlLabelPress={openUnrealizedPnlExplain}
                                onCostPriceLabelPress={openCostPriceExplain}
                                onSharePress={() =>
                                    handleShare({
                                        ...item.data,
                                        tokenKey:
                                            item.data.tokenKey == 'USD'
                                                ? 'USDT'
                                                : item.data.tokenKey,
                                        // ShareModal 现货用 data.costPrice → 展示成本价，传 openPrice 无效
                                        costPrice:
                                            item?.data?.symbol === 'USDT' ||
                                            item?.data?.symbol === 'USD'
                                                ? '1.00'
                                                : item.data.costPrice,
                                    })
                                }
                            />
                        )

                    // ── 合约持仓卡片
                    case 'contract':
                        return (
                            <RWAContract
                                item={item.data}
                                onSharePress={() => handleShare({ ...item.data, type: 'futures' })}
                                isLast={item.isLast}
                            />
                        )

                    case 'preIpo':
                        return <PreIpoCard item={item.data} t={t} isLast={item.isLast} />

                    // ── 空状态（持仓列表为空时）
                    case 'empty':
                        return (
                            <View className="items-center justify-center">
                                <EmptyDataComponent
                                    showEmpty={true}
                                    customText={t(item.customTextKey || 'common_no_related_data')}
                                />
                            </View>
                        )

                    case 'skeletonPortfolio':
                        return <HoldingsRowSkeleton />

                    // ── 交易历史（整块独立组件）
                    case 'tradeHistory':
                        return <TradeHistoryScreen />

                    default:
                        return null
                }
            })()
            return <View style={proportStyles.ph20}>{content}</View>
        },
        [
            activeTab,
            activeInvestTab,
            topTab,
            investTabLabels,
            t,
            setActiveTab,
            handleInvestmentTabChange,
            handleShare,
            openUnrealizedPnlExplain,
            openCostPriceExplain,
        ],
    )

    /**
     * FlatList 头部组件（不参与列表滚动逻辑，随页面自然滚动）
     *  - 资产余额卡片
     *  - 充值 / 提现 / 划转 / 历史 操作按钮
     *  - 账户分布（资金账户 + 交易账户）
     *  - 分割线（负 margin 贯穿全宽，突破外层 ph20 内边距）
     *
     * 用 useCallback 获得稳定引用，避免 FlatList 频繁 remount 头部
     */
    const listHeader = useMemo(
        () => (
            <View>
                <View style={proportStyles.ph20}>
                    {/* 资产余额卡片 onTipsPress={handleBalanceTips} */}
                    <AssetBalanceCard
                        onTodayEarningsPress={noop}
                        snapshotData={assetSnapshotData}
                    />

                    {/* 充值 / 提现 / 划转 / 历史 操作按钮区 */}
                    <View
                        className="flex-row items-center justify-between"
                        style={[proportStyles.ph12, proportStyles.mt28, proportStyles.mb28]}
                    >
                        {/* 充值 */}
                        <Pressable
                            disabled={depositChecking}
                            onPress={async () => {
                                if (depositChecking) return

                                // 接口没回来就下判断会把老用户误判成需要绑卡；
                                // hasBindCard 为真已经足够放行，其余情况先等这次的 userType（与首页一致）
                                if (
                                    !isUserRechageRef.current &&
                                    depositUserTypeRef.current === null
                                ) {
                                    setDepositChecking(true)
                                    try {
                                        await withTimeout(
                                            depositGateRef.current ?? loadDepositGate(),
                                            8000,
                                        )
                                    } finally {
                                        setDepositChecking(false)
                                    }
                                }

                                // userType 1=老用户（走旧充值流程）2=xcard用户（需判断是否绑卡）
                                // 接口返回过字符串形式的 userType，统一转数字再比，避免漏判
                                const depositUserType = normalizeUserType(
                                    depositUserTypeRef.current ?? userType,
                                )
                                if (depositUserType === 1 || isUserRechageRef.current) {
                                    navigation.navigate('SelectAssetScreen', { type: 'receive' })
                                    return
                                }

                                setBindcardcontent('xcard_bind_card_before_recharge')
                                setBindCardPresentKey((k) => k + 1)
                                setBindCardPopVisible(true)
                            }}
                            className="flex-col items-center"
                            style={proportStyles.gap4}
                        >
                            <View
                                className="flex justify-center items-center bg-[--color-text-green]"
                                style={[proportStyles.wh44, proportStyles.br16]}
                            >
                                {depositChecking ? (
                                    <ActivityIndicator size="small" color="#000000" />
                                ) : (
                                    <RechargeRecordIcon width={24} height={24} fill="#000000" />
                                )}
                            </View>
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text] font-[400] leading-normal text-center"
                                style={proportStyles.fs12}
                            >
                                {t('ipo_subscribe_deposit')}
                            </AppText>
                        </Pressable>

                        {/* 提现 */}
                        <Pressable
                            onPress={() => {
                                navigation.navigate('SelectAssetScreen', { type: 'send' })
                            }}
                            className="flex-col items-center"
                            style={proportStyles.gap4}
                        >
                            <View
                                className="flex justify-center items-center bg-[--color-text-green]"
                                style={[proportStyles.wh44, proportStyles.br16]}
                            >
                                <WithdrawalRecordIcon width={24} height={24} fill="#000000" />
                            </View>
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text] font-[400] leading-normal text-center"
                                style={proportStyles.fs12}
                            >
                                {t('account_asset_withdraw')}
                            </AppText>
                        </Pressable>

                        {/* 划转 */}
                        <Pressable
                            onPress={async () => {
                                // 优先用本次拉取 / store；未知时先等 gate，避免断网失败放行
                                let transferUserType = normalizeUserType(
                                    depositUserTypeRef.current ?? userType,
                                )
                                if (transferUserType == null) {
                                    try {
                                        await withTimeout(
                                            depositGateRef.current ?? loadDepositGate(),
                                            8000,
                                        )
                                    } catch {
                                        // ignore
                                    }
                                    transferUserType = normalizeUserType(
                                        depositUserTypeRef.current ?? userType,
                                    )
                                }
                                // 老用户暂未开放；仍未知则禁止跳转（与资金账户「拿到前不放行」一致）
                                if (transferUserType === 1) {
                                    setNotYetOpenSheet((s) => ({
                                        visible: true,
                                        presentKey: s.presentKey + 1,
                                    }))
                                    return
                                }
                                if (transferUserType == null) return
                                navigation.navigate('Transfer')
                            }}
                            className="flex-col items-center"
                            style={proportStyles.gap4}
                        >
                            <View
                                className="flex justify-center items-center bg-[--color-text-green]"
                                style={[proportStyles.wh44, proportStyles.br16]}
                            >
                                <TransferRecordIcon width={24} height={24} fill="#000000" />
                            </View>
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text] font-[400] leading-normal text-center"
                                style={proportStyles.fs12}
                            >
                                {t('account_asset_transfer')}
                            </AppText>
                        </Pressable>

                        {/* 历史记录 */}
                        <Pressable
                            onPress={() => setHistoryPickerOpen(true)}
                            className="flex-col items-center"
                            style={proportStyles.gap4}
                        >
                            <View
                                className="flex justify-center items-center bg-[--color-text-green]"
                                style={[proportStyles.wh44, proportStyles.br16]}
                            >
                                <HistoryIcon2 width={24} height={24} fill="#000000" />
                            </View>
                            <AppText
                                fontFamily="medium"
                                className="text-[--color-text] font-[400] leading-normal text-center"
                                style={proportStyles.fs12}
                            >
                                {t('search_history')}
                            </AppText>
                        </Pressable>

                        {/* 全球速汇暂时不加 */}
                    </View>

                    {/* 最近充值状态 */}
                    <RecentRechargeStatus />

                    {/* 账户分布：资金账户 + 交易账户余额 showBalance={showBalance} */}
                    <MarginBalanceCard navigation={navigation} snapshotData={assetSnapshotData} />

                    {/* 分割线 */}
                </View>
                <View className="h-[1px] bg-[--color-border-header]" style={[proportStyles.mv20]} />
            </View>
        ),
        // showBalance 变化时头部余额显示需更新；userType 影响按钮逻辑；
        // depositChecking 决定充值按钮显示图标还是 loading，漏掉的话转圈不会渲染
        [
            userType,
            depositChecking,
            loadDepositGate,
            t,
            navigation,
            assetSnapshotData,
            setHistoryPickerOpen,
        ], //showBalance, handleBalanceTips,
    )

    return (
        <View className="flex-1">
            <ShareModal ref={shareModalRef} />
            <UnrealizedPnlExplainModal
                visible={unrealizedPnlExplainOpen}
                onClose={() => setUnrealizedPnlExplainOpen(false)}
                variant="spot"
            />
            <CostPriceExplainModal
                visible={costPriceExplainOpen}
                onClose={() => setCostPriceExplainOpen(false)}
            />
            <FlatList
                data={flatListData}
                keyExtractor={keyExtractor}
                renderItem={renderItem}
                ListHeaderComponent={listHeader}
                // data[0]（tabBar）吸顶；index 不计入 ListHeaderComponent
                // stickyHeaderIndices={[0]}
                showsVerticalScrollIndicator={false}
                scrollEventThrottle={100}
                contentContainerStyle={flatListContentStyle}
                // Android 上关闭裁剪优化，避免干扰 stickyHeaderIndices 渲染
                removeClippedSubviews={false}
            />

            {/* ── 余额说明弹窗 ── */}
            {/* <ModalAlert
                visible={visible}
                onClose={handleBalanceTips}
                containerStyle={proportStyles.br20}
            >
                <View style={[proportStyles.ph24, proportStyles.pt32]}>
                    <View className="flex-col" style={proportStyles.gap24}>
                        <View className="flex-row items-center justify-center">
                            <AppText fontFamily="medium"
                                className="text-[--color-text] font-[500]"
                                style={[proportStyles.fs18, proportStyles.lh18]}
                            >
                                {t('stonks_stock_account_balance')}
                            </AppText>
                        </View>
                        <View className="flex-row">
                            <AppText fontFamily="medium"
                                className="text-[--color-text] font-[400]"
                                style={[proportStyles.fs14, proportStyles.lh20]}
                            >
                                {t('account_asset_platform_description')}
                            </AppText>
                        </View>
                        <Pressable
                            className="flex-row justify-center border-[--color-background-primary100] border-t"
                            onPress={handleBalanceTips}
                        >
                            <AppText fontFamily="medium"
                                className="text-[--color-text] font-[500]"
                                style={[proportStyles.fs16, proportStyles.lh17, proportStyles.p15]}
                            >
                                {t('account_asset_ok')}
                            </AppText>
                        </Pressable>
                    </View>
                </View>
            </ModalAlert> */}

            {/* ── 绑卡引导弹窗 ── */}
            <CardBindingPop
                open={bindCardPopVisible}
                presentKey={bindCardPresentKey}
                onClose={() => setBindCardPopVisible(false)}
                onConfirm={() => {
                    setBindCardPopVisible(false)
                    navigation.navigate('BottomTabs', { screen: 'Wallet' })
                }}
                content={t(bindcardcontent)}
            />

            {/* ── 功能未开放提示 ── */}
            <NotYetOpen
                open={notYetOpenSheet.visible}
                presentKey={notYetOpenSheet.presentKey}
                onClose={() => setNotYetOpenSheet((s) => ({ ...s, visible: false }))}
            />

            <AccountHistoryPickerSheet
                open={historyPickerOpen}
                onClose={() => setHistoryPickerOpen(false)}
                onSelect={(marketType) => {
                    if (marketType === 'ipo') {
                        navigation.navigate('IpoRecord')
                    } else {
                        navigation.navigate('TradeOrders', { marketType })
                    }
                }}
            />

            <HomeFloatingResource page={RESOURCE_PAGE.ASSETS} />
        </View>
    )
}
