import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigation } from '@react-navigation/native'
import { useIsFocused } from '@react-navigation/native'
import { useSelector } from 'react-redux'

import { useRequireLogin } from '@/hooks/useRequireLogin'
import { getUserType } from '@/api/auth'
import { xcardRechargeRate } from '@/api/xcard'

const DEFAULT_ROUTE_NAME = 'SelectAssetScreen'
const DEFAULT_ROUTE_PARAMS = { type: 'receive' }

export function useDepositAction(options = {}) {
    const navigation = useNavigation()
    const isScreenFocused = useIsFocused()
    const { userInfo } = useSelector((state) => state.user)
    const { requireLogin, isLoggedIn } = useRequireLogin()
    const [depositUserType, setDepositUserType] = useState(null)
    const xcardHasBindCardRef = useRef(null)
    const {
        routeName = DEFAULT_ROUTE_NAME,
        routeParams = DEFAULT_ROUTE_PARAMS,
        bindCardContentKey = 'xcard_bind_card_before_recharge',
        loginRedirect = undefined,
    } = options
    const [bindCardPopVisible, setBindCardPopVisible] = useState(false)
    const [bindCardPresentKey, setBindCardPresentKey] = useState(0)

    useEffect(() => {
        if (!isScreenFocused || !isLoggedIn || !userInfo?.email) {
            if (!isLoggedIn || !userInfo?.email) {
                setDepositUserType(null)
                xcardHasBindCardRef.current = null
            }
            return
        }

        getUserType({ email: userInfo.email })
            .then((res) => {
                setDepositUserType(res?.data?.userType ?? null)
            })
            .catch(() => {
                setDepositUserType(null)
            })

        xcardRechargeRate()
            .then((res) => {
                xcardHasBindCardRef.current = res?.data?.hasBindCard
            })
            .catch(() => {
                xcardHasBindCardRef.current = null
            })
    }, [isScreenFocused, isLoggedIn, userInfo?.email])

    const handleDepositPress = useCallback(() => {
        requireLogin(() => {
            // 1: 老用户 2: Xcard 用户（与资产页/现货交易页充值逻辑一致）
            const userType = depositUserType
            const hasBindCard = xcardHasBindCardRef.current
            // 暂时去除  和其他页面逻辑充值保持一致
            // if (userType == null || hasBindCard == null) return

            if (userType === 1 || hasBindCard) {
                navigation.navigate(routeName, routeParams)
                return
            }

            setBindCardPresentKey((k) => k + 1)
            setBindCardPopVisible(true)
        }, loginRedirect)
    }, [requireLogin, loginRedirect, depositUserType, navigation, routeName, routeParams])

    const handleBindCardPopClose = useCallback(() => {
        setBindCardPopVisible(false)
    }, [])

    const handleBindCardPopConfirm = useCallback(() => {
        setBindCardPopVisible(false)
        navigation.navigate('BottomTabs', { screen: 'Wallet' })
    }, [navigation])

    return {
        handleDepositPress,
        depositUserType,
        hasBindCard: xcardHasBindCardRef.current,
        bindCardPopProps: {
            open: bindCardPopVisible,
            presentKey: bindCardPresentKey,
            onClose: handleBindCardPopClose,
            onConfirm: handleBindCardPopConfirm,
            contentKey: bindCardContentKey,
        },
    }
}
