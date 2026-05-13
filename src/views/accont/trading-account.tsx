import React, { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { View, ScrollView, Pressable, Image, Modal, StyleSheet, type ViewStyle } from 'react-native'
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
    WithdrawalRecordIcon,
    TransferRecordIcon,
    HistoryIcon2,
} from '@/assets/icon'
import AssetSlidersIcon from '@/assets/icon/accont/AssetSlidersIcon'
import { xcardRechargeRate } from '@/api/xcard'
import { assetSnapshot } from '@/api/accont'
import { getUserType } from '@/api/auth'
import { stockMySpotPos } from '@/api/us-trade'
import { formatNumberWithCommasFixed2, truncateDecimalTrimZero } from '@/utils/utils'
import { proportStyles } from '@/styles/proportStyles'
import NotYetOpen from '@/components/NotYetOpen'
import CardBindingPop from './components/CardBindingPop'
import AccountDisplaySettingsSheet, {
    filterSpotItemsBySmallAssetSetting,
} from './components/AccountDisplaySettingsSheet'
import { setShowBalance } from '@/store/slices/userslices'
import Blurred3DBadge from '@/components/Blurred3DImage'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import { proportionalScale, scale, verticalScale } from '@/utils/size-matters'
import usePersistedShowSmallAssets from '@/hooks/usePersistedShowSmallAssets'

// eslint-disable-next-line @typescript-eslint/no-require-imports
const USDTICON = require('@/assets/images/chain-logo/USDT.png') as number

function looseNav(navigation: NavigationProp<ParamListBase>) {
    return navigation as unknown as { navigate: (name: string, params?: object) => void }
}

/** 与 `PortfolioScreen` RWAStock 现货头部 `getScaledSize` / `iconWrapper` 一致 */
function getScaledSize(size: number): number {
    const w = proportStyles.w1.width
    return (typeof w === 'number' ? w : 0) * size
}

const SPOT_ICON_WRAPPER: ViewStyle = {
    width: getScaledSize(38),
    height: getScaledSize(38),
    borderRadius: getScaledSize(50),
    overflow: 'visible',
}

const TRADING_ASSET_SKELETON_ROWS = 5

/** 资产列表首拉骨架（对齐 renderRow：左图标 + 双行，右金额 + 盈亏） */
function TradingAssetListSkeleton() {
    const theme = useSelector((s: { user: { theme?: string } }) => s.user.theme)
    const background = theme === 'light' ? '#d9d9d9' : '#555555'
    const highlight = theme === 'light' ? '#ffffff' : '#666666'

    return (
        <SkeletonLoading background={background} highlight={highlight}>
            <View>
                {Array.from({ length: TRADING_ASSET_SKELETON_ROWS }).map((_, index) => (
                    <View
                        key={index}
                        className={`flex-row items-center justify-between ${
                            index < TRADING_ASSET_SKELETON_ROWS - 1
                                ? 'border-b border-[--color-border-header]'
                                : ''
                        }`}
                        style={proportStyles.pv14}
                    >
                        <View
                            className="min-w-0 flex-1 flex-row items-center"
                            style={proportStyles.gap2}
                        >
                            <View
                                className="rounded-full bg-[--color-background-primary100]"
                                style={SPOT_ICON_WRAPPER}
                            />
                            <View className="min-w-0 flex-1 flex-col" style={proportStyles.gap4}>
                                <View
                                    className="rounded bg-[--color-background-primary100]"
                                    style={{ height: verticalScale(15), width: '42%' }}
                                />
                                <View
                                    className="rounded bg-[--color-background-primary100]"
                                    style={{ height: verticalScale(12), width: '30%' }}
                                />
                            </View>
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
                ))}
            </View>
        </SkeletonLoading>
    )
}

/** 主标题估值：与资产页账户分布一致，`$` + `formatNumberWithCommasFixed2` */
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
    tradeAcctBal?: number | string
    [key: string]: unknown
}

type SpotPositionItem = {
    symbol?: string
    balance?: string | number
    useBalance?: string | number
    amtTotal?: string | number
    pnlAmt?: number | string
    pnlRatio?: number | string
    icon?: string | number | null
    product?: number | string | null
}

type TradingAccountProps = {
    navigation: NavigationProp<ParamListBase>
}

export default function TradingAccount({ navigation }: TradingAccountProps) {
    const nav = looseNav(navigation)
    const { t } = useTranslation()
    const dispatch = useDispatch()
    const isFocused = useIsFocused()
    const showBalance = useSelector((s: { user: { showBalance: boolean } }) => s.user.showBalance)
    const userInfo = useSelector(
        (s: { user: { userInfo?: { email?: string } } }) => s.user.userInfo,
    )
    const [transferInfo, setTransferInfo] = useState<TransferInfoData>({})
    const [userType, setUserType] = useState<number | null>(null)
    const hasBindCardRef = useRef<boolean | null | undefined>(null)
    /** 同一次挂载内仅首进做一次全量拉取；离开再回由轮询更新，避免重复骨架刷新 */
    const initialFullLoadDoneRef = useRef(false)
    const [loading, setLoading] = useState(true)
    /** 首屏 true：避免尚未请求时 `spotItems=[]` 误判为「无资产」空态，应先展示列表骨架 */
    const [spotLoading, setSpotLoading] = useState(true)
    const [spotItems, setSpotItems] = useState<SpotPositionItem[]>([])
    const [notYetOpenSheet, setNotYetOpenSheet] = useState({ visible: false, presentKey: 0 })
    const [bindCardPopVisible, setBindCardPopVisible] = useState(false)
    const [bindCardPresentKey, setBindCardPresentKey] = useState(0)
    const [bindcardcontent, setBindcardcontent] = useState('xcard_bind_card_before_recharge')
    const [valuePnlExplainOpen, setValuePnlExplainOpen] = useState(false)
    const [displaySettingsOpen, setDisplaySettingsOpen] = useState(false)
    /** 开关关时隐藏估值在 (0, 1) USDT 的现货行；默认开；与资金账户共用 AsyncStorage */
    const [showSmallAssets, setShowSmallAssets] = usePersistedShowSmallAssets()

    const balanceRaw = transferInfo?.tradeAcctBal

    /** 与资产页 `MarginBalanceCard` 一致：交易账户余额来自 `assetSnapshot`，非 `getTransferInfo` */
    const fetchTransfer = useCallback(() => {
        return assetSnapshot()
            .then((res) => setTransferInfo((res.data || {}) as TransferInfoData))
            .catch(() => {})
    }, [])

    const fetchSpot = useCallback(() => {
        setSpotLoading(true)
        return stockMySpotPos({ page: 1, pageSize: 100, use: 2 })
            .then((res) => {
                console.log('fetchSpot res', res?.data?.items)
                const raw = Array.isArray(res?.data?.items) ? res.data.items : []
                const items = raw as SpotPositionItem[]
                setSpotItems(
                    [...items].sort((a, b) =>
                        a.symbol === 'USDT' ? -1 : b.symbol === 'USDT' ? 1 : 0,
                    ),
                )
            })
            .catch(() => setSpotItems([]))
            .finally(() => setSpotLoading(false))
    }, [])

    useEffect(() => {
        initialFullLoadDoneRef.current = false
    }, [userInfo?.email])

    useFocusEffect(
        useCallback(() => {
            let cancelled = false
            if (!initialFullLoadDoneRef.current) {
                setLoading(true)
                Promise.all([fetchTransfer(), fetchSpot()]).finally(() => {
                    setLoading(false)
                    if (!cancelled) initialFullLoadDoneRef.current = true
                })
                if (userInfo?.email) {
                    getUserType({ email: userInfo.email })
                        .then((res) => setUserType(res.data?.userType))
                        .catch(() => {})
                }
                xcardRechargeRate()
                    .then((res) => {
                        hasBindCardRef.current = res.data?.hasBindCard
                    })
                    .catch(() => {})
            }
            return () => {
                cancelled = true
            }
        }, [userInfo?.email, fetchTransfer, fetchSpot]),
    )

    useEffect(() => {
        if (!isFocused) return
        const tick = () => {
            fetchTransfer()
            fetchSpot()
        }
        const id = setInterval(tick, 8000)
        return () => clearInterval(id)
    }, [isFocused, fetchTransfer, fetchSpot])

    const toggleBalance = () => {
        dispatch(setShowBalance(!showBalance))
    }

    const goTransfer = () => {
        if (userType === 1) {
            setNotYetOpenSheet((s) => ({ visible: true, presentKey: s.presentKey + 1 }))
            return
        }
        // fromType/toType 与 `transfer.jsx` ACCOUNT_TYPES 一致：FUNDING=3、TRADING=1
        nav.navigate('Transfer', { fromType: 1, toType: 3 })
    }

    const goRecharge = () => {
        if (userType === 1 || hasBindCardRef.current) {
            nav.navigate('SelectAssetScreen', { type: 'receive' })
            return
        }
        setBindcardcontent('xcard_bind_card_before_recharge')
        setBindCardPresentKey((k) => k + 1)
        setBindCardPopVisible(true)
    }

    const mainValuation = mainValuationText(loading, showBalance, balanceRaw)

    const displaySpotItems = useMemo(
        () => filterSpotItemsBySmallAssetSetting(spotItems, showSmallAssets),
        [spotItems, showSmallAssets],
    )

    /** 有可见现货行时才展示「名称/数量」「价值/盈亏」表头 */
    const showTradingAssetColumnHeaders = spotItems.length > 0 && displaySpotItems.length > 0

    const renderRow = (item: SpotPositionItem, index: number, listLen: number) => {
        const isUsdt = String(item.symbol || '').toUpperCase() === 'USDT'
        const symLabel = isUsdt ? 'USDT' : `${item.symbol || ''}.M`
        const qtyLine = showBalance ? '***' : String(item.balance ?? '0')
        const onRowPress = () => {
            if (!isUsdt && item.symbol) {
                nav.navigate('Stonks100ChartDetailsV2', { symbol: item.symbol })
            }
        }

        const rightPrimary = showBalance
            ? '***'
            : isUsdt
              ? `$${formatNumberWithCommasFixed2(item.balance ?? item.useBalance ?? 0, '0.00')}`
              : `$${formatNumberWithCommasFixed2(item.amtTotal ?? 0, '0.00')}`

        const pnlNum = Number(item?.pnlAmt)
        const ratioNum = Number(item?.pnlRatio)
        const pnlStr = showBalance
            ? '***'
            : Number.isFinite(pnlNum)
              ? `${pnlNum >= 0 ? '$' : '-$'}${formatNumberWithCommasFixed2(Math.abs(pnlNum), '0.00')}`
              : '$0.00'
        const ratioStr = showBalance
            ? ''
            : Number.isFinite(ratioNum)
              ? ` (${ratioNum >= 0 ? '+' : ''}${truncateDecimalTrimZero(ratioNum, 2)}%)`
              : ' (0%)'
        const pnlNeutral =
            (!Number.isFinite(pnlNum) || pnlNum === 0) &&
            (!Number.isFinite(ratioNum) || ratioNum === 0)
        const pnlPositive = pnlNeutral
            ? true
            : Number.isFinite(pnlNum)
              ? pnlNum > 0
              : Number.isFinite(ratioNum) && ratioNum > 0

        return (
            <Pressable
                key={String(item.symbol) + index}
                onPress={onRowPress}
                disabled={isUsdt}
                className={`flex-col ${index < listLen - 1 ? 'border-b border-[--color-border-header]' : ''}`}
                style={proportStyles.pv14}
            >
                <View className="flex-row items-center justify-between">
                    <View className="flex-row flex-1 items-center" style={proportStyles.gap12}>
                        {isUsdt ? (
                            <View className="items-center justify-center" style={SPOT_ICON_WRAPPER}>
                                <Image
                                    source={USDTICON}
                                    style={{ width: '100%', height: '100%' }}
                                    className="rounded-full"
                                />
                            </View>
                        ) : (
                            <View
                                className="items-center justify-center bg-[--color-background-primary100]"
                                style={SPOT_ICON_WRAPPER}
                            >
                                <Blurred3DBadge
                                    src={item.icon}
                                    symbol={item.symbol}
                                    product={item.product}
                                    containerSize={getScaledSize(30)}
                                    size={getScaledSize(22)}
                                    bgRadius={8}
                                />
                            </View>
                        )}
                        <View className="min-w-0 flex-1 flex-col" style={proportStyles.gap4}>
                            <AppText
                                className="font-[500] text-[--color-text]"
                                style={proportStyles.fs16}
                                numberOfLines={1}
                                useFontForAllLanguages
                            >
                                {symLabel}
                            </AppText>
                            <AppText
                                className="font-[400] text-[--color-text-weak]"
                                style={proportStyles.fs12}
                                numberOfLines={1}
                                useFontForAllLanguages
                            >
                                {qtyLine}
                            </AppText>
                        </View>
                    </View>
                    <View className="flex-col items-end" style={proportStyles.gap4}>
                        <AppText
                            className="font-[500] text-[--color-text]"
                            style={proportStyles.fs16}
                            useFontForAllLanguages
                        >
                            {rightPrimary}
                        </AppText>
                        {!isUsdt ? (
                            <AppText
                                fontFamily="medium"
                                style={proportStyles.fs12}
                                className={
                                    pnlNeutral
                                        ? 'font-[500] text-[--color-text-subtle]'
                                        : pnlPositive
                                          ? 'font-[500] text-[--color-text-up]'
                                          : 'font-[500] text-[--color-text-down]'
                                }
                                useFontForAllLanguages
                            >
                                {pnlStr}
                                {ratioStr}
                            </AppText>
                        ) : null}
                    </View>
                </View>
            </Pressable>
        )
    }

    return (
        <View className="flex-1 bg-[--bg-color]">
            <ScrollView
                className="flex-1"
                contentContainerStyle={[proportStyles.ph20, proportStyles.pt12, proportStyles.pb32]}
                showsVerticalScrollIndicator={false}
            >
                <View className="flex-row items-center" style={proportStyles.gap4}>
                    <AppText
                        // fontFamily="medium"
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
                    style={[proportStyles.mt20, proportStyles.mb8]}
                >
                    <AccountActionPill
                        icon={<RechargeRecordIcon width={24} height={24} fill="#000000" />}
                        label={t('ipo_subscribe_deposit')}
                        onPress={goRecharge}
                    />
                    {userType == 1 && (
                        <AccountActionPill
                            icon={<WithdrawalRecordIcon width={24} height={24} fill="#000000" />}
                            label={t('account_asset_withdraw')}
                            onPress={() => nav.navigate('SelectAssetScreen', { type: 'send' })}
                        />
                    )}

                    <AccountActionPill
                        icon={<TransferRecordIcon width={24} height={24} fill="#000000" />}
                        label={t('account_asset_transfer')}
                        onPress={goTransfer}
                    />
                    <AccountActionPill
                        icon={<HistoryIcon2 size={24} fill="#000000" />}
                        label={t('search_history')}
                        onPress={() => nav.navigate('TradeOrders', { marketType: 'asset_bill' })}
                    />
                </View>

                <View
                    className="bg-[--color-border-header]"
                    style={[proportStyles.h1, proportStyles.mv20]}
                />

                <View className="flex-row items-center justify-between" style={proportStyles.mb12}>
                    <AppText className="font-[500] text-[--color-text]" style={proportStyles.fs20}>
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

                {showTradingAssetColumnHeaders ? (
                    <View className="flex-row items-end justify-between" style={proportStyles.mb14}>
                        <AppText
                            className="font-[400] text-[--color-text-weak]"
                            style={proportStyles.fs12}
                        >
                            {t('account_wallet_col_name_qty')}
                        </AppText>
                        <Pressable
                            onPress={() => setValuePnlExplainOpen(true)}
                            hitSlop={8}
                            accessibilityRole="button"
                            accessibilityLabel={t('account_wallet_col_value_pnl')}
                        >
                            <View className="border-b border-dashed border-[--color-text-weak]">
                                <AppText
                                    className="font-[400] text-[--color-text-weak]"
                                    style={proportStyles.fs12}
                                >
                                    {t('account_wallet_col_value_pnl')}
                                </AppText>
                            </View>
                        </Pressable>
                    </View>
                ) : null}

                {spotLoading && spotItems.length === 0 ? (
                    <TradingAssetListSkeleton />
                ) : spotItems.length === 0 ? (
                    <EmptyDataComponent
                        showEmpty={true}
                        customText={t('stonks_no_assets') as any}
                    />
                ) : displaySpotItems.length === 0 ? (
                    <EmptyDataComponent
                        showEmpty={true}
                        customText={t('account_wallet_small_assets_filtered_empty') as any}
                    />
                ) : (
                    displaySpotItems.map((it, i) => renderRow(it, i, displaySpotItems.length))
                )}
            </ScrollView>

            <NotYetOpen
                open={notYetOpenSheet.visible}
                presentKey={notYetOpenSheet.presentKey}
                onClose={() => setNotYetOpenSheet((s) => ({ ...s, visible: false }))}
                onConfirm={() => {}}
                content={t('not_yet_open')}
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

            <Modal
                visible={valuePnlExplainOpen}
                transparent
                animationType="fade"
                onRequestClose={() => setValuePnlExplainOpen(false)}
            >
                <View style={valuePnlModalStyles.root}>
                    <Pressable
                        style={[StyleSheet.absoluteFillObject, valuePnlModalStyles.backdrop]}
                        onPress={() => setValuePnlExplainOpen(false)}
                        accessibilityRole="button"
                        accessibilityLabel={t('stonks_close')}
                    />
                    <View
                        className="bg-[--modal-bg-color]"
                        style={valuePnlModalStyles.card}
                        onStartShouldSetResponder={() => true}
                    >
                        <AppText
                            fontFamily="semibold"
                            className="text-center font-[600] text-[--color-text]"
                            style={valuePnlModalStyles.title}
                            useFontForAllLanguages
                        >
                            {t('account_wallet_col_value_pnl')}
                        </AppText>
                        <ScrollView
                            style={valuePnlModalStyles.scroll}
                            showsVerticalScrollIndicator={false}
                            bounces={false}
                        >
                            <AppText
                                className="font-[400] text-[--color-text]"
                                style={valuePnlModalStyles.body}
                                useFontForAllLanguages
                            >
                                {t('account_wallet_value_pnl_modal_p1')}
                            </AppText>
                            <AppText
                                className="font-[400] text-[--color-text]"
                                style={[valuePnlModalStyles.body, valuePnlModalStyles.bodyGap]}
                                useFontForAllLanguages
                            >
                                {t('account_wallet_value_pnl_modal_p2')}
                            </AppText>
                            <AppText
                                fontFamily="medium"
                                className="font-[500] text-[--color-text]"
                                style={[valuePnlModalStyles.body, valuePnlModalStyles.bodyGap]}
                                useFontForAllLanguages
                            >
                                {t('account_wallet_value_pnl_modal_formula')}
                            </AppText>
                            <AppText
                                className="font-[400] text-[--color-text]"
                                style={[valuePnlModalStyles.body, valuePnlModalStyles.bodyGap]}
                                useFontForAllLanguages
                            >
                                {t('account_wallet_value_pnl_modal_p3')}
                            </AppText>
                        </ScrollView>
                        <View
                            className="bg-[--color-border-header]"
                            style={valuePnlModalStyles.divider}
                        />
                        <Pressable
                            onPress={() => setValuePnlExplainOpen(false)}
                            style={valuePnlModalStyles.okBtn}
                            accessibilityRole="button"
                        >
                            <AppText
                                fontFamily="medium"
                                className="font-[500] text-[--color-text]"
                                style={valuePnlModalStyles.okText}
                            >
                                {t('account_asset_ok')}
                            </AppText>
                        </Pressable>
                    </View>
                </View>
            </Modal>
        </View>
    )
}

const valuePnlModalStyles = StyleSheet.create({
    backdrop: {
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    root: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: scale(20),
    },
    card: {
        width: '100%',
        maxWidth: scale(320),
        borderRadius: scale(14),
        paddingTop: verticalScale(20),
        paddingHorizontal: scale(20),
        overflow: 'hidden',
        zIndex: 1,
    },
    title: {
        fontSize: proportionalScale(16),
        lineHeight: verticalScale(24),
        marginBottom: verticalScale(14),
    },
    scroll: {
        maxHeight: verticalScale(320),
    },
    body: {
        fontSize: proportionalScale(14),
        lineHeight: verticalScale(22),
    },
    bodyGap: {
        marginTop: verticalScale(12),
    },
    divider: {
        height: StyleSheet.hairlineWidth,
        marginTop: verticalScale(16),
        marginHorizontal: scale(-20),
    },
    okBtn: {
        paddingVertical: verticalScale(14),
        alignItems: 'center',
        justifyContent: 'center',
    },
    okText: {
        fontSize: proportionalScale(16),
        lineHeight: verticalScale(22),
    },
})
