/**
 * AccountPage - 资产账户页
 *
 * 滚动架构说明：
 *  整页使用单一 FlatList 作为滚动容器，将所有内容"拍平"成数据项：
 *
 *  ListHeaderComponent  → 资产卡片 + 操作按钮 + 账户分布 + 分割线（随列表滚动）
 *  data[0]  tabBar      → Tab 条，配合 stickyHeaderIndices={[1]} 吸顶（ListHeaderComponent 占 index 0，数据项需 +1）
 *  data[1]  subTabs     → 现货 / 合约 切换芯片（仅持仓 Tab 时存在）
 *  data[2+] items       → 持仓卡片 / 空状态 / 交易历史
 *
 *  好处：
 *  1. Tab 条原生吸顶，无需手动监听 onScroll
 *  2. 切换 Tab 只是替换 data 数组，FlatList 天然处理高度变化，无跳动
 *  3. minHeight 保证内容不足一屏时依然可以滚动触发吸顶
 */
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { View, FlatList, Pressable, StyleSheet, Dimensions } from 'react-native'
import AppText from '@/components/AppText'
import PagerView from 'react-native-pager-view'
import { useTranslation } from 'react-i18next'
import ModalAlert from '@/components/ModalAlert'
import {
    RechargeRecordIcon,
    WithdrawalRecordIcon,
    TransferRecordIcon,
    HistoryIcon2,
} from '@/assets/icon'
import { useSelector, useDispatch } from 'react-redux'
import { setShowBalance } from '@/store/slices/userslices'
import { truncateDecimalTrimZero } from '@/utils/utils'
import { RWAStock, RWAContract } from './components/PortfolioScreen'
import TradeHistoryScreen from './components/TradeHistoryScreen'
import { useIsFocused } from '@react-navigation/native'
import AssetBalanceCard from './components/AssetBalanceCard'
import { TopTabsBar } from '@/components/Toptabs'
import { getTransferInfo, xcardRechargeRate } from '@/api/xcard'
import { getUserType } from '@/api/auth'
import CardBindingPop from './components/CardBindingPop'
import NotYetOpen from '@/components/NotYetOpen'
import { proportStyles } from '@/styles/proportStyles'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import { usePortfolioData } from './hooks/usePortfolioData'
import { scale, verticalScale } from '@/utils/size-matters'

// 屏幕高度：用于 contentContainerStyle minHeight，保证内容不足时可滚动
const { height: SCREEN_HEIGHT } = Dimensions.get('window')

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

// ─────────────────────────────────────────────────────────────
// 账户分布卡片（资金账户 + 交易账户余额）
// ─────────────────────────────────────────────────────────────
const MarginBalanceCard = ({}) => {
    const [transferInfo, setTransferInfo] = useState({})
    const showBalance = useSelector((state) => state.user.showBalance)
    const isFocused = useIsFocused()
    const { t } = useTranslation()

    // 页面聚焦时重新拉取划转信息
    useEffect(() => {
        if (!isFocused) return
        getTransferInfo()
            .then((res) => {
                console.log('res.data>>>>>>>>>>>>', res.data)
                setTransferInfo(res.data)
            })
            .catch((err) => {
                console.log('获取划转信息失败', err)
            })
    }, [isFocused])

    return (
        <View className="flex-col" style={proportStyles.gap16}>
            <View className="flex-row justify-between">
                <AppText fontFamily="medium"
                    className="text-[--color-text] font-[600] leading-normal"
                    style={proportStyles.fontSize17}
                >
                    {t('account_asset_account_distribution')}
                </AppText>
            </View>
            <View className="flex-row bg-[--bg-color] gap-3">
                {/* 资金账户余额 */}
                <View
                    className="flex-1 flex-col bg-[--background-color-bg-rh]"
                    style={[proportStyles.p12, proportStyles.br8]}
                >
                    <AppText fontFamily="medium"
                        className="text-[--color-text-subtle] font-[400] leading-normal"
                        style={proportStyles.fontSize12}
                    >
                        {t('xcard_funding_account')}
                    </AppText>
                    <AppText fontFamily="medium"
                        className="text-[--color-text] font-[500] leading-normal"
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.5}
                        style={proportStyles.fontSize22}
                     useFontForAllLanguages>
                        {showBalance
                            ? '***'
                            : '$' + Number.isFinite(Number(transferInfo?.fundAcctBal))
                              ? truncateDecimalTrimZero(Number(transferInfo.fundAcctBal), 2)
                              : '--'}
                    </AppText>
                </View>
                {/* 交易账户余额 */}
                <View
                    className="flex-1 flex-col bg-[--background-color-bg-rh]"
                    style={[proportStyles.p12, proportStyles.br8]}
                >
                    <AppText fontFamily="medium"
                        className="text-[--color-text-subtle] font-[400] leading-normal"
                        style={proportStyles.fontSize12}
                    >
                        {t('account_asset_trading_account')}
                    </AppText>
                    <AppText fontFamily="medium"
                        className="text-[--color-text] font-[500] leading-normal"
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.5}
                        style={proportStyles.fontSize22}
                     useFontForAllLanguages>
                        {showBalance
                            ? '***'
                            : '$' + Number.isFinite(Number(transferInfo?.tradeAcctBal))
                              ? truncateDecimalTrimZero(Number(transferInfo.tradeAcctBal), 2)
                              : '--'}
                    </AppText>
                </View>
            </View>
        </View>
    )
}

// ─────────────────────────────────────────────────────────────
// 主页面
// ─────────────────────────────────────────────────────────────
export default function AccountPage({ route, navigation }) {
    const [activeTab, setActiveTab] = useState(0)
    const [visible, setVisible] = useState(false)
    const userInfo = useSelector((state) => state.user.userInfo)
    const showBalance = useSelector((state) => state.user.showBalance)
    const dispatch = useDispatch()

    const isUserRechageRef = useRef(null)
    const [userType, setUserType] = useState(null)
    const [notYetOpenSheet, setNotYetOpenSheet] = useState({ visible: false, presentKey: 0 })
    const [bindCardPopVisible, setBindCardPopVisible] = useState(false)
    const [bindCardPresentKey, setBindCardPresentKey] = useState(0)
    const [bindcardcontent, setBindcardcontent] = useState('xcard_bind_card_before_recharge')

    const { t } = useTranslation()
    const isFocused = useIsFocused()

    // 持仓数据及子 Tab 状态（现货 / 合约），逻辑已抽离至 usePortfolioData
    // 只有在持仓 Tab（activeTab === 0）时才轮询，切换到其他 Tab 时自动暂停
    const { spotPositions, contractPositions, activeSubTab, setActiveSubTab } = usePortfolioData(
        activeTab === 0,
    )

    // PagerView ref，用于芯片点击时命令式切换页面
    const pagerRef = useRef(null)
    // 记录两个页面各自的内容高度，PagerView 取最大值以容纳较高的一页
    const [pageHeights, setPageHeights] = useState([300, 300])
    const pagerHeight = Math.max(...pageHeights)

    // 芯片点击 → 同步 PagerView 页面
    useEffect(() => {
        pagerRef.current?.setPage(activeSubTab)
    }, [activeSubTab])

    // Tab 标题
    const topTab = useMemo(() => [t('account_investment')], [t])
    // 子 Tab 标题：现货 / 合约
    const subTabLabels = useMemo(() => [t('dela_spot'), t('tab_bar_text_contract')], [t])

    // 获取用户来源（老用户 / xcard 用户），用于控制充值入口逻辑
    useEffect(() => {
        if (!isFocused) return
        getUserType({ email: userInfo?.email })
            .then((res) => {
                console.log('[ getUserType ] >', res)
                setUserType(res.data?.userType)
            })
            .catch((err) => {
                console.log('获取用户来源失败', err)
            })
        xcardRechargeRate().then((res) => {
            isUserRechageRef.current = res.data?.hasBindCard
        })
    }, [isFocused, userInfo?.email])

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
            // ② 子 Tab 条（现货 / 合约切换）
            items.push({ type: 'subTabs', key: 'subTabs' })

            // ③ 持仓内容区：整块交给 PagerView，支持左右滑动切换
            items.push({ type: 'portfolio', key: 'portfolio' })
        } else if (activeTab === 1) {
            // ② 交易历史（整块组件，单条数据）
            items.push({ type: 'tradeHistory', key: 'tradeHistory' })
        }

        return items
    }, [activeTab])

    /**
     * 渲染各类型行
     * 使用 useCallback 避免 FlatList 因函数引用变化重绘已渲染的行
     */
    const renderItem = useCallback(
        ({ item }) => {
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
                            {subTabLabels.map((label, index) => (
                                <Pressable
                                    key={index}
                                    onPress={() => setActiveSubTab(index)}
                                    style={styles.tabChip}
                                    className={`${
                                        activeSubTab === index
                                            ? 'bg-[--color-background-primary100]'
                                            : ''
                                    } items-center justify-center`}
                                >
                                    <AppText fontFamily="medium"
                                        style={proportStyles.fontSize13}
                                        className="font-[500] text-[--color-text] text-center"
                                     useFontForAllLanguages>
                                        {label}
                                    </AppText>
                                </Pressable>
                            ))}
                        </View>
                    )

                // ── 持仓 PagerView（现货 / 合约左右滑动）
                case 'portfolio': {
                    // 现货页内容（复用到测量层和 PagerView 两处）
                    const spotContent =
                        spotPositions.length === 0 ? (
                            <View className="items-center justify-center">
                                <EmptyDataComponent
                                    showEmpty={true}
                                    customText={t('common_no_related_data')}
                                />
                            </View>
                        ) : (
                            spotPositions.map((pos, i) => (
                                <RWAStock
                                    key={`spot-${pos.symbol}-${i}`}
                                    item={pos}
                                    isLast={i === spotPositions.length - 1}
                                />
                            ))
                        )

                    // 合约页内容
                    const contractContent =
                        contractPositions.length === 0 ? (
                            <View className="items-center justify-center">
                                <EmptyDataComponent
                                    showEmpty={true}
                                    customText={t('common_no_related_data')}
                                />
                            </View>
                        ) : (
                            contractPositions.map((pos, i) => (
                                <RWAContract
                                    key={`contract-${pos.symbol}-${i}`}
                                    item={pos}
                                    handleShare={noop}
                                    isLast={i === contractPositions.length - 1}
                                />
                            ))
                        )

                    return (
                        <View>
                            {/*
                             * 测量层：绝对定位 + 不可见 + 不拦截事件
                             * PagerView 内部的 View 会被拉伸到 PagerView 高度，
                             * 无法测量内容自然高度；因此在 PagerView 外单独测量。
                             */}
                            <View
                                style={{ position: 'absolute', opacity: 0, width: '100%' }}
                                pointerEvents="none"
                            >
                                <View
                                    onLayout={(e) => {
                                        const h = e.nativeEvent.layout.height
                                        if (h > 0)
                                            setPageHeights((prev) =>
                                                prev[0] === h ? prev : [h, prev[1]],
                                            )
                                    }}
                                >
                                    {spotContent}
                                </View>
                            </View>
                            <View
                                style={{ position: 'absolute', opacity: 0, width: '100%' }}
                                pointerEvents="none"
                            >
                                <View
                                    onLayout={(e) => {
                                        const h = e.nativeEvent.layout.height
                                        if (h > 0)
                                            setPageHeights((prev) =>
                                                prev[1] === h ? prev : [prev[0], h],
                                            )
                                    }}
                                >
                                    {contractContent}
                                </View>
                            </View>

                            {/* 实际 PagerView，高度由测量层决定 */}
                            <PagerView
                                ref={pagerRef}
                                style={{ height: pagerHeight }}
                                initialPage={activeSubTab}
                                offscreenPageLimit={1}
                                onPageSelected={(e) => setActiveSubTab(e.nativeEvent.position)}
                            >
                                <View key="spot">{spotContent}</View>
                                <View key="contract">{contractContent}</View>
                            </PagerView>
                        </View>
                    )
                }

                // ── 交易历史（整块独立组件）
                case 'tradeHistory':
                    return <TradeHistoryScreen />

                default:
                    return null
            }
        },
        [
            activeTab,
            activeSubTab,
            topTab,
            subTabLabels,
            t,
            setActiveTab,
            setActiveSubTab,
            pagerHeight,
            pagerRef,
            spotPositions,
            contractPositions,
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
    const renderListHeader = useCallback(
        () => (
            <View>
                {/* 资产余额卡片 onTipsPress={handleBalanceTips} */}
                <AssetBalanceCard onTodayEarningsPress={noop} />

                {/* 充值 / 提现 / 划转 / 历史 操作按钮区 */}
                <View
                    className="flex-row items-center justify-between"
                    style={[proportStyles.ph12, proportStyles.mt28, proportStyles.mb28]}
                >
                    {/* 充值 */}
                    <Pressable
                        onPress={() => {
                            if (!userType) return
                            // userType 1=老用户（走旧充值流程）2=xcard用户（需判断是否绑卡）
                            if (userType === 1) {
                                navigation.navigate('SelectAssetScreen', { type: 'receive' })
                                return
                            }
                            if (isUserRechageRef.current === null) return
                            if (isUserRechageRef.current) {
                                navigation.navigate('SelectAssetScreen', { type: 'receive' })
                            } else {
                                // 未绑卡，弹出绑卡引导
                                setBindcardcontent('xcard_bind_card_before_recharge')
                                setBindCardPresentKey((k) => k + 1)
                                setBindCardPopVisible(true)
                            }
                        }}
                        className="flex-col items-center"
                        style={proportStyles.gap4}
                    >
                        <View
                            className="flex justify-center items-center bg-[--color-text-green]"
                            style={[proportStyles.wh44, proportStyles.br16]}
                        >
                            <RechargeRecordIcon width={24} height={24} fill="#000000" />
                        </View>
                        <AppText fontFamily="medium"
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
                        <AppText fontFamily="medium"
                            className="text-[--color-text] font-[400] leading-normal text-center"
                            style={proportStyles.fs12}
                        >
                            {t('account_asset_withdraw')}
                        </AppText>
                    </Pressable>

                    {/* 划转 */}
                    <Pressable
                        onPress={() => {
                            console.log('[ userType ] >', userType)
                            // 老用户暂未开放划转
                            if (userType && userType === 1) {
                                setNotYetOpenSheet((s) => ({
                                    visible: true,
                                    presentKey: s.presentKey + 1,
                                }))
                                return
                            }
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
                        <AppText fontFamily="medium"
                            className="text-[--color-text] font-[400] leading-normal text-center"
                            style={proportStyles.fs12}
                        >
                            {t('account_asset_transfer')}
                        </AppText>
                    </Pressable>

                    {/* 历史记录 */}
                    {/* <Pressable
                        onPress={() => {}}
                        className="flex-col items-center"
                        style={proportStyles.gap4}
                    >
                        <View
                            className="flex justify-center items-center bg-[--color-text-green]"
                            style={[proportStyles.wh44, proportStyles.br16]}
                        >
                            <HistoryIcon2 width={24} height={24} fill="#000000" />
                        </View>
                        <AppText fontFamily="medium"
                            className="text-[--color-text] font-[400] leading-normal text-center"
                            style={proportStyles.fs12}
                        >
                            {t('search_history')}
                        </AppText>
                    </Pressable> */}

                    {/* 全球速汇暂时不加 */}
                </View>

                {/* 账户分布：资金账户 + 交易账户余额 showBalance={showBalance} */}
                <MarginBalanceCard />

                {/* 分割线 */}
                <View
                    className="h-[1px] bg-[--color-border-line]"
                    style={[proportStyles.mv20, { marginHorizontal: -20 }]}
                />
            </View>
        ),
        // showBalance 变化时头部余额显示需更新；userType 影响按钮逻辑
        [userType, t], //showBalance, handleBalanceTips,
    )

    return (
        <View className="flex-1" style={proportStyles.ph20}>
            <FlatList
                data={flatListData}
                keyExtractor={keyExtractor}
                renderItem={renderItem}
                ListHeaderComponent={renderListHeader}
                // data[0]（tabBar）吸顶
                // ListHeaderComponent 占用 ScrollView 子节点 index=0，
                // 数据项 index 需要 +1：tabBar 在 data[0] → stickyHeaderIndices={[1]}
                stickyHeaderIndices={[1]}
                showsVerticalScrollIndicator={false}
                scrollEventThrottle={16}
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
        </View>
    )
}
