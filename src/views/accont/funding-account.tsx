import React, { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { View, ScrollView, Pressable, Image, type ViewStyle } from 'react-native'
import SkeletonLoading from 'expo-skeleton-loading'
import { useTranslation } from 'react-i18next'
import { useFocusEffect, useIsFocused } from '@react-navigation/native'
import type { NavigationProp, ParamListBase } from '@react-navigation/native'
import { useSelector, useDispatch } from 'react-redux'
import AppText from '@/components/AppText'
import Icon from '@/components/Icon'
import EyeIcon from '@/assets/icon/home/EyeIcon'
import {
    RechargeRecordIcon,
    TransferRecordIcon,
    WithdrawalRecordIcon,
    HistoryIcon2,
} from '@/assets/icon'
import AssetSlidersIcon from '@/assets/icon/accont/AssetSlidersIcon'
import { xcardRechargeRate } from '@/api/xcard'
import { myFundAcctList } from '@/api/accont'
import { formatNumberWithCommasFixed2 } from '@/utils/utils'
import { proportStyles } from '@/styles/proportStyles'
import NotYetOpen from '@/components/NotYetOpen'
import CardBindingPop from './components/CardBindingPop'
import AccountDisplaySettingsSheet, {
    isFundingUsdtRowHiddenBySmallFilter,
} from './components/AccountDisplaySettingsSheet'
import AccountHistoryPickerSheet from './components/AccountHistoryPickerSheet'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import { setShowBalance } from '@/store/slices/userslices'
import { proportionalScale, scale, verticalScale } from '@/utils/size-matters'
import usePersistedShowSmallAssets from '@/hooks/usePersistedShowSmallAssets'

// eslint-disable-next-line @typescript-eslint/no-require-imports
const USDTICON = require('@/assets/images/chain-logo/USDT.png') as number

/** 根栈未声明 ParamList 时的宽松导航（与项目其余 JS 页面一致） */
function looseNav(navigation: NavigationProp<ParamListBase>) {
    return navigation as unknown as { navigate: (name: string, params?: object) => void }
}

const ACCOUNT_LIST_ICON_WRAP: ViewStyle = {
    width: proportStyles.wh30.width,
    height: proportStyles.wh30.height,
}

/** 资金账户 USDT 单行骨架（左图标 + 名称，右可用 + 法币估值两行） */
function FundingUsdtRowSkeleton() {
    const theme = useSelector((s: { user: { theme?: string } }) => s.user.theme)
    const background = theme === 'light' ? '#d9d9d9' : '#555555'
    const highlight = theme === 'light' ? '#ffffff' : '#666666'

    return (
        <SkeletonLoading background={background} highlight={highlight}>
            <View
                className="flex-row items-center justify-between border-b border-[--color-border-header]"
                style={proportStyles.pv14}
            >
                <View className="flex-row items-center flex-1 min-w-0" style={proportStyles.gap8}>
                    <View
                        className="rounded-full bg-[--color-background-primary100]"
                        style={ACCOUNT_LIST_ICON_WRAP}
                    />
                    <View
                        className="rounded bg-[--color-background-primary100]"
                        style={{ height: verticalScale(15), width: scale(48) }}
                    />
                </View>
                <View className="flex-col items-end" style={proportStyles.gap4}>
                    <View
                        className="rounded bg-[--color-background-primary100]"
                        style={{
                            height: verticalScale(15),
                            width: scale(80),
                            alignSelf: 'flex-end',
                        }}
                    />
                    <View
                        className="rounded bg-[--color-background-primary100]"
                        style={{
                            height: verticalScale(12),
                            width: scale(96),
                            alignSelf: 'flex-end',
                        }}
                    />
                </View>
            </View>
        </SkeletonLoading>
    )
}

/** 与资产页 `AssetBalanceCard` / 账户分布一致：千分位 + 两位小数，`0` → `0.00` */
function formatAccountValuation(val: unknown, hidden: boolean): string {
    if (hidden) return '****'
    if (val === undefined || val === null || val === '') return '--'
    if (!Number.isFinite(Number(val))) return '--'
    return formatNumberWithCommasFixed2(val, '0.00')
}

/** 主标题估值：与 `index.jsx` 账户分布卡片一致，`$` + `formatNumberWithCommasFixed2` */
function mainValuationText(loading: boolean, showBalance: boolean, balanceRaw: unknown): string {
    if (loading) return '--'
    if (showBalance) return '****'
    if (balanceRaw === undefined || balanceRaw === null || balanceRaw === '') return '--'
    if (!Number.isFinite(Number(balanceRaw))) return '0'
    return '$' + formatNumberWithCommasFixed2(balanceRaw, '0.00')
}

function AccountActionPill({
    icon,
    label,
    onPress,
}: {
    icon: ReactNode
    label: string
    onPress: () => void
}) {
    return (
        <Pressable
            onPress={onPress}
            className="flex-1 flex-col items-center"
            style={proportStyles.gap4}
        >
            <View
                className="flex items-center justify-center bg-[--color-text-green]"
                style={[proportStyles.wh44, proportStyles.br16]}
            >
                {icon}
            </View>
            <AppText
                fontFamily="medium"
                className="text-[--color-text] font-[400] leading-normal text-center"
                style={proportStyles.fs12}
                numberOfLines={1}
            >
                {label}
            </AppText>
        </Pressable>
    )
}

type TransferInfoData = {
    /** 资金账户总估值 USDT（对应接口 `nowAmtTotal`） */
    fundAcctBal?: number | string
    /** USDT 行可用余额 `useBalance` */
    fundUseBalance?: number | string
    /** USDT 行估值 USDT `amtTotal` */
    fundAmtTotal?: number | string
    /** USDT 行总余额 `balance` */
    fundBalance?: number | string
    /** 列表返回的 USDT 图标 URL，可选 */
    fundUsdtIcon?: string
    /** `myFundAcctList` 的 `items` 是否有至少一条（无列表则资产区走空态） */
    fundHasItems?: boolean
    [key: string]: unknown
}

type FundingAccountProps = {
    navigation: NavigationProp<ParamListBase>
}

export default function FundingAccount({ navigation }: FundingAccountProps) {
    const nav = looseNav(navigation)
    const { t } = useTranslation()
    const dispatch = useDispatch()
    const isFocused = useIsFocused()
    const showBalance = useSelector((s: { user: { showBalance: boolean } }) => s.user.showBalance)
    const userInfo = useSelector(
        (s: { user: { userInfo?: { email?: string } } }) => s.user.userInfo,
    )
    const [transferInfo, setTransferInfo] = useState<TransferInfoData>({})
    const userTypeFromStore = useSelector(
        (s: { user: { userType?: number | { userType?: number | string } | null } }) =>
            s.user.userType,
    )
    const userTypeRaw =
        userTypeFromStore != null && typeof userTypeFromStore === 'object'
            ? userTypeFromStore?.userType
            : userTypeFromStore
    const userType =
        userTypeRaw === undefined || userTypeRaw === null || userTypeRaw === ''
            ? null
            : Number(userTypeRaw)
    /** 在拿到 userType 之前禁止跳转，避免快速连点时 `userType` 仍为 null 绕过「暂未开放」 */
    const hasBindCardRef = useRef<boolean | null | undefined>(null)
    /** 同一次挂载内仅首进全量拉取；再聚焦依赖轮询 */
    const initialFullLoadDoneRef = useRef(false)
    const [loading, setLoading] = useState(true)
    const [notYetOpenSheet, setNotYetOpenSheet] = useState({ visible: false, presentKey: 0 })
    const [bindCardPopVisible, setBindCardPopVisible] = useState(false)
    const [bindCardPresentKey, setBindCardPresentKey] = useState(0)
    const [bindcardcontent, setBindcardcontent] = useState('xcard_bind_card_before_recharge')
    const [displaySettingsOpen, setDisplaySettingsOpen] = useState(false)
    const [historyPickerOpen, setHistoryPickerOpen] = useState(false)
    /** 与交易账户共用 AsyncStorage；默认开启「显示小额资产」 */
    const [showSmallAssets, setShowSmallAssets] = usePersistedShowSmallAssets()

    const balanceRaw = transferInfo?.fundAcctBal
    /** 小额过滤与「可用」列：优先 `useBalance`，否则回退总估值 */
    const fundingDustBalanceRaw = transferInfo?.fundUseBalance ?? balanceRaw

    /** 接口未返回有效资金总估值（无字段/空串/非数字）时视为无数据，列表区走空态 */
    const hasValidFundBal =
        balanceRaw !== undefined &&
        balanceRaw !== null &&
        !(typeof balanceRaw === 'string' && balanceRaw.trim() === '') &&
        Number.isFinite(Number(balanceRaw))

    /** `items` 为空时资产列表不展示行，走空态（与无有效余额共用空态文案 `stonks_no_assets`） */
    const fundHasListData = transferInfo.fundHasItems === true

    /** 资金账户：`/api/v1/stock/myFundAcctList`，`symbol: ''` 拉全部 */
    const fetchTransfer = useCallback(() => {
        return myFundAcctList({ symbol: '' })
            .then((res) => {
                const d = (res?.data || {}) as {
                    nowAmtTotal?: number | string
                    items?: Array<{
                        symbol?: string
                        useBalance?: number | string
                        balance?: number | string
                        amtTotal?: number | string
                        icon?: string
                    }>
                }
                const items = Array.isArray(d.items) ? d.items : []
                const usdt =
                    items.find((it) => String(it?.symbol || '').toUpperCase() === 'USDT') ||
                    items[0] ||
                    {}
                const icon = typeof usdt.icon === 'string' ? usdt.icon : undefined
                const totalVal = d.nowAmtTotal ?? usdt.amtTotal ?? usdt.balance
                setTransferInfo({
                    fundAcctBal: totalVal,
                    fundUseBalance: usdt.useBalance,
                    fundAmtTotal: usdt.amtTotal,
                    fundBalance: usdt.balance,
                    fundHasItems: items.length > 0,
                    ...(icon && (icon.startsWith('http://') || icon.startsWith('https://'))
                        ? { fundUsdtIcon: icon }
                        : {}),
                } as TransferInfoData)
            })
            .catch(() => setTransferInfo({}))
    }, [])

    useEffect(() => {
        initialFullLoadDoneRef.current = false
    }, [userInfo?.email])

    useFocusEffect(
        useCallback(() => {
            let cancelled = false
            if (!initialFullLoadDoneRef.current) {
                setLoading(true)
                fetchTransfer().finally(() => {
                    setLoading(false)
                    if (!cancelled) initialFullLoadDoneRef.current = true
                })
                xcardRechargeRate()
                    .then((res) => {
                        hasBindCardRef.current = res.data?.hasBindCard
                    })
                    .catch(() => {})
            }
            return () => {
                cancelled = true
            }
        }, [fetchTransfer]),
    )

    useEffect(() => {
        if (!isFocused) return
        const id = setInterval(fetchTransfer, 8000)
        return () => clearInterval(id)
    }, [isFocused, fetchTransfer])

    const toggleBalance = () => {
        dispatch(setShowBalance(!showBalance))
    }

    const showFundingNotYetOpen = () => {
        setNotYetOpenSheet((s) => ({ visible: true, presentKey: s.presentKey + 1 }))
    }

    const goTransfer = () => {
        if (userType === 1) {
            showFundingNotYetOpen()
            return
        }
        // fromType/toType 与 `transfer.jsx` ACCOUNT_TYPES 一致：FUNDING=3、TRADING=1
        nav.navigate('Transfer', { fromType: 3, toType: 1 })
    }

    const goRecharge = () => {
        if (userType === 1) {
            showFundingNotYetOpen()
            return
        }
        if (hasBindCardRef.current) {
            nav.navigate('SelectAssetScreen', { type: 'receive' })
            return
        }
        setBindcardcontent('xcard_bind_card_before_recharge')
        setBindCardPresentKey((k) => k + 1)
        setBindCardPopVisible(true)
    }

    const goFundingHistory = () => {
        if (userType === 1) {
            showFundingNotYetOpen()
            return
        }
        setHistoryPickerOpen(true)
    }

    const mainValuation = mainValuationText(loading, showBalance, balanceRaw)

    const fundingRowHiddenByFilter = isFundingUsdtRowHiddenBySmallFilter(
        showSmallAssets,
        hasValidFundBal,
        fundingDustBalanceRaw,
    )

    const amtForFiatRow = transferInfo?.fundAmtTotal ?? transferInfo?.fundUseBalance ?? balanceRaw
    /** 有可见列表行时才展示「名称 / 可用」表头 */
    const showFundingAssetColumnHeaders =
        !loading && hasValidFundBal && fundHasListData && !fundingRowHiddenByFilter
    const rowPlaceholder = loading || !hasValidFundBal
    const avail = showBalance
        ? '***'
        : rowPlaceholder
          ? '--'
          : formatAccountValuation(transferInfo?.fundUseBalance ?? balanceRaw, false)
    const fiat = showBalance
        ? '***'
        : rowPlaceholder
          ? '--'
          : `$${formatAccountValuation(amtForFiatRow, false)}`

    return (
        <View className="flex-1 bg-[--bg-color]">
            <ScrollView
                className="flex-1"
                contentContainerStyle={[proportStyles.ph20, proportStyles.pt12, proportStyles.pb32]}
                showsVerticalScrollIndicator={false}
            >
                <View className="flex-row items-center" style={proportStyles.gap4}>
                    <AppText
                        className="font-[400] text-[--color-text-weak] leading-normal"
                        style={proportStyles.fs12}
                    >
                        {t('account_wallet_valuation_usdt')}
                    </AppText>
                    <Pressable onPress={toggleBalance} hitSlop={10}>
                        {showBalance ? (
                            <Icon
                                style={{}}
                                size={proportionalScale(16)}
                                className="text-[--color-icon-subtle]"
                                icon="&#xe6b6;"
                            />
                        ) : (
                            <EyeIcon size={proportionalScale(16)} />
                        )}
                    </Pressable>
                </View>

                <AppText
                    fontFamily="medium"
                    className="text-[--color-text] font-[600] leading-normal"
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.45}
                    style={[proportStyles.fontSize32, proportStyles.mt8]}
                    useFontForAllLanguages
                >
                    {mainValuation}
                </AppText>

                <View
                    className="flex-row items-center justify-between"
                    style={[proportStyles.mt24, proportStyles.mb8]}
                >
                    <AccountActionPill
                        icon={<RechargeRecordIcon width={24} height={24} fill="#000000" />}
                        label={t('ipo_subscribe_deposit')}
                        onPress={goRecharge}
                    />
                    {/*资金账户 只有 Xcard用户的 提现 */}
                    {userType === 2 && (
                        <AccountActionPill
                            icon={<WithdrawalRecordIcon width={24} height={24} fill="#000000" />}
                            label={t('account_asset_withdraw')}
                            onPress={() =>
                                nav.navigate('SelectAssetScreen', { type: 'send', accountType: 3 })
                            }
                        />
                    )}
                    <AccountActionPill
                        icon={<TransferRecordIcon width={24} height={24} fill="#000000" />}
                        label={t('account_asset_transfer')}
                        onPress={goTransfer}
                    />

                    <AccountActionPill
                        icon={<HistoryIcon2 fill="#000000" />}
                        label={t('search_history')}
                        onPress={goFundingHistory}
                    />
                </View>

                <View
                    className="bg-[--color-border-header]"
                    style={[proportStyles.h1, proportStyles.mv20]}
                />

                <View className="flex-row items-center justify-between" style={proportStyles.mb10}>
                    <AppText
                        fontFamily="medium"
                        className="font-[500] text-[--color-text]"
                        style={proportStyles.fs20}
                    >
                        {t('stonks_asset')}
                    </AppText>
                    <Pressable
                        hitSlop={12}
                        accessibilityRole="button"
                        accessibilityLabel={t('account_wallet_asset_controls_a11y')}
                        onPress={() => setDisplaySettingsOpen(true)}
                    >
                        <AssetSlidersIcon size={proportionalScale(22)} />
                    </Pressable>
                </View>

                {showFundingAssetColumnHeaders ? (
                    <View className="flex-row items-end justify-between" style={proportStyles.mb8}>
                        <AppText
                            className="font-[400] text-[--color-text-weak]"
                            style={proportStyles.fs12}
                        >
                            {t('stonks_detail_name')}
                        </AppText>
                        <AppText
                            className="font-[400] text-[--color-text-weak]"
                            style={proportStyles.fs12}
                        >
                            {t('account_asset_available')}
                        </AppText>
                    </View>
                ) : null}

                {loading ? (
                    <FundingUsdtRowSkeleton />
                ) : !hasValidFundBal || !fundHasListData ? (
                    <EmptyDataComponent
                        showEmpty={true}
                        customText={t('stonks_no_assets') as any}
                    />
                ) : fundingRowHiddenByFilter ? (
                    <EmptyDataComponent
                        showEmpty={true}
                        customText={t('account_wallet_small_assets_filtered_empty') as any}
                    />
                ) : (
                    <View
                        className="flex-row items-center justify-between border-b border-[--color-border-header]"
                        style={proportStyles.pv14}
                    >
                        <View className="flex-row items-center flex-1" style={proportStyles.gap8}>
                            <View
                                className="items-center justify-center overflow-hidden rounded-full"
                                style={ACCOUNT_LIST_ICON_WRAP}
                            >
                                <Image
                                    source={
                                        typeof transferInfo?.fundUsdtIcon === 'string' &&
                                        (transferInfo.fundUsdtIcon.startsWith('http://') ||
                                            transferInfo.fundUsdtIcon.startsWith('https://'))
                                            ? { uri: transferInfo.fundUsdtIcon }
                                            : USDTICON
                                    }
                                    className="w-full h-full rounded-full"
                                />
                            </View>
                            <AppText
                                fontFamily="medium"
                                className="font-[600] text-[--color-text]"
                                style={proportStyles.fs16}
                                useFontForAllLanguages
                            >
                                USDT
                            </AppText>
                        </View>
                        <View className="flex-col items-end" style={proportStyles.gap12}>
                            <AppText
                                fontFamily="medium"
                                className="font-[600] text-[--color-text]"
                                style={proportStyles.fs16}
                                useFontForAllLanguages
                            >
                                {avail}
                            </AppText>
                            <AppText
                                fontFamily="medium"
                                className="font-[400] text-[--color-text-weak]"
                                style={proportStyles.fs12}
                                useFontForAllLanguages
                            >
                                {fiat}
                            </AppText>
                        </View>
                    </View>
                )}
            </ScrollView>

            <NotYetOpen
                open={notYetOpenSheet.visible}
                presentKey={notYetOpenSheet.presentKey}
                onClose={() => setNotYetOpenSheet((s) => ({ ...s, visible: false }))}
                onConfirm={() => {}}
                content={t('funding_account_not_yet_open')}
            />

            <CardBindingPop
                open={bindCardPopVisible}
                presentKey={bindCardPresentKey}
                onClose={() => setBindCardPopVisible(false)}
                onConfirm={() => {
                    setBindCardPopVisible(false)
                    nav.navigate('BottomTabs', { screen: 'Wallet' })
                }}
                content={t(bindcardcontent)}
            />

            <AccountDisplaySettingsSheet
                open={displaySettingsOpen}
                onClose={() => setDisplaySettingsOpen(false)}
                showSmallAssets={showSmallAssets}
                onShowSmallAssetsChange={setShowSmallAssets}
            />

            <AccountHistoryPickerSheet
                open={historyPickerOpen}
                onClose={() => setHistoryPickerOpen(false)}
                onSelect={(marketType) => {
                    if (marketType === 'ipo') {
                        nav.navigate('IpoRecord')
                    } else {
                        nav.navigate('TradeOrders', { marketType })
                    }
                }}
            />
        </View>
    )
}
