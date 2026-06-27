import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { View, Pressable } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import { activateCardCoupon } from '@/api/card'
import CardIllustrateIcon from '@/assets/icon/card/CardIllustrateIcon'
import CardRecordIcon from '@/assets/icon/card/CardRecordIcon'
import { useToast } from '@/hooks/useToast.jsx'
import { useSumsubKyc } from '@/hooks/useSumsubKyc'
import CardCouponFilterBar from './components/CardCouponFilterBar'
import CardFilterSheet from './components/CardFilterSheet'
import CardCouponDetailSheet from './components/CardCouponDetailSheet'
import CardCouponList from './components/CardCouponList'
import useCardCouponFilters from './hooks/useCardCouponFilters'
import useCardCouponList, { CARD_STATUS } from './hooks/useCardCouponList'

const CardCenter = () => {
    const navigation = useNavigation()
    const { t } = useTranslation()
    const toast = useToast()
    const { ensureKycPassed } = useSumsubKyc({ levelName: 'id-only' })
    const activatingRewardIdRef = useRef(null)
    const [detailCoupon, setDetailCoupon] = useState(null)
    const {
        selectedTypeKey,
        selectedStatusKey,
        activeSheet,
        setActiveSheet,
        selectedTypeLabel,
        selectedStatusLabel,
        typeOptions,
        statusOptions,
        handleSheetSelect,
    } = useCardCouponFilters()

    const { coupons, initialLoading, refreshing, loadingMore, loadMore, onRefresh } =
        useCardCouponList({
            typeKey: selectedTypeKey,
            statusKey: selectedStatusKey,
        })

    const handlePressUse = useCallback(
        (item) => {
            navigation.navigate('BottomTabs', {
                screen: 'ContractPage',
                params: {
                    mode: 'rwaContract',
                },
            })
        },
        [navigation],
    )

    const handlePressAction = useCallback(
        async (item) => {
            if (item.status === CARD_STATUS.USABLE) {
                handlePressUse(item)
                return
            }

            if (item.status !== CARD_STATUS.TO_ACTIVATE) return
            if (activatingRewardIdRef.current === item.rewardId) return

            activatingRewardIdRef.current = item.rewardId
            try {
                // const kycPassed = await ensureKycPassed()
                // if (!kycPassed) return

                const res = await activateCardCoupon({ rewardId: item.rewardId })
                if (res?.extra?.code !== 0) {
                    toast.show({
                        message: res?.extra?.msg || t('xcard_activation_failed'),
                        type: 'error',
                    })
                    return
                }

                toast.show({
                    message: t('xcard_activation_success'),
                    type: 'success',
                })

                await onRefresh()
            } catch (error) {
                console.error('[CardCenter] activate failed:', error)
                toast.show({
                    message: error?.msg || t('xcard_activation_failed'),
                    type: 'error',
                })
            } finally {
                activatingRewardIdRef.current = null
            }
        },
        [t, toast, onRefresh, handlePressUse, ensureKycPassed],
    )

    useLayoutEffect(() => {
        navigation.setOptions({
            headerRight: () => (
                <View className="flex-row items-center" style={{ gap: 16 }}>
                    {/* <Pressable
                        onPress={() => {
                        }}
                    >
                        <CardExchangeIcon size={20} />
                    </Pressable> */}
                    <Pressable onPress={() => navigation.navigate('CardCenterRecord')}>
                        <CardRecordIcon size={20} />
                    </Pressable>
                    <Pressable onPress={() => navigation.navigate('CardCenterGuide')}>
                        <CardIllustrateIcon size={20} />
                    </Pressable>
                </View>
            ),
        })
    }, [navigation])

    return (
        <View className="flex-1 bg-[--bg-color]">
            <CardCouponFilterBar
                variant="center"
                typeLabel={selectedTypeLabel}
                statusLabel={selectedStatusLabel}
                onPressType={() => setActiveSheet('type')}
                onPressStatus={() => setActiveSheet('status')}
                activeSheet={activeSheet}
            />

            <CardCouponList
                loading={initialLoading}
                refreshing={refreshing}
                loadingMore={loadingMore}
                data={coupons}
                onRefresh={onRefresh}
                onEndReached={loadMore}
                onPressAction={handlePressAction}
                onPressInfo={setDetailCoupon}
            />

            <CardCouponDetailSheet
                isOpen={detailCoupon !== null}
                coupon={detailCoupon}
                onClose={() => setDetailCoupon(null)}
            />

            <CardFilterSheet
                isOpen={activeSheet === 'type'}
                sheetType="type"
                options={typeOptions}
                selectedKey={selectedTypeKey}
                onClose={() => setActiveSheet(null)}
                onSelect={handleSheetSelect}
            />

            <CardFilterSheet
                isOpen={activeSheet === 'status'}
                sheetType="status"
                options={statusOptions}
                selectedKey={selectedStatusKey}
                onClose={() => setActiveSheet(null)}
                onSelect={handleSheetSelect}
            />
        </View>
    )
}

export default CardCenter
