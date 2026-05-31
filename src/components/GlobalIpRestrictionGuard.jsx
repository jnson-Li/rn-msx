import { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigation } from '@react-navigation/native'

import { IpRestrictionContent } from '@/components/IpRestrictionModal'
import { useModalStack } from '@/components/ModalStackProvider'
import { clearSessionAndLogout } from '@/utils/logout'
import { clearServiceToken } from '@/utils/intercom'
import { resetMarketUiState } from '@/store/slices/market-slice'
import { clearAllMarketData } from '@/store/slices/market-data-slice'

const IP_RESTRICTED_COUNTRY_CODES = ['US', 'HK']
const SESSION_STARTED_AT = Date.now()
const IP_RESTRICTION_MODAL_ID = 'ip-restriction'

let hasShownThisSession = false

function isIpv6Address(value) {
    return typeof value === 'string' && value.trim().includes(':')
}

export default function GlobalIpRestrictionGuard({ enabled = true }) {
    const hasShownThisMountRef = useRef(false)
    const hasForcedLogoutRef = useRef(false)
    const [isOpen, setIsOpen] = useState(false)
    const [restrictedCountryCode, setRestrictedCountryCode] = useState('')
    const { regionLocationDetail, regionLocationFetchedAt } = useSelector((state) => state.appFlags)
    const dispatch = useDispatch()
    const navigation = useNavigation()
    const { showModal, hideModal } = useModalStack()
    const isEnabled = enabled
    const isForceRestricted = restrictedCountryCode === 'US'
    const ip =
        typeof regionLocationDetail?.ip === 'string' && regionLocationDetail.ip
            ? regionLocationDetail.ip
            : undefined

    const forceLogout = async () => {
        if (hasForcedLogoutRef.current) return

        hasForcedLogoutRef.current = true
        await clearServiceToken()
        dispatch(resetMarketUiState())
        dispatch(clearAllMarketData())
        await clearSessionAndLogout()
        navigation.reset({
            index: 0,
            routes: [{ name: 'Login' }],
        })
    }

    useEffect(() => {
        if (!isEnabled) {
            setIsOpen(false)
            setRestrictedCountryCode('')
        }
    }, [isEnabled])

    useEffect(() => {
        if (!isEnabled) return
        if (hasShownThisSession || hasShownThisMountRef.current) return
        if (regionLocationFetchedAt == null || regionLocationFetchedAt < SESSION_STARTED_AT) {
            return
        }

        const normalizedRegionCountryCode = String(
            regionLocationDetail?.countryCode || '',
        ).toUpperCase()
        const shouldBlockByIpRestriction =
            regionLocationDetail?.isOpen === true &&
            IP_RESTRICTED_COUNTRY_CODES.includes(normalizedRegionCountryCode)
        const shouldSkipRestrictionModal = isIpv6Address(ip)

        if (!shouldBlockByIpRestriction || shouldSkipRestrictionModal) return

        hasShownThisMountRef.current = true
        hasShownThisSession = true
        setRestrictedCountryCode(normalizedRegionCountryCode)
        setIsOpen(true)

        if (normalizedRegionCountryCode === 'US') {
            forceLogout().catch((error) => {
                console.error('[GlobalIpRestrictionGuard] force logout failed:', error)
            })
        }
    }, [isEnabled, regionLocationDetail, regionLocationFetchedAt])

    useEffect(() => {
        if (!isOpen) {
            hideModal(IP_RESTRICTION_MODAL_ID)
            return
        }

        showModal({
            id: IP_RESTRICTION_MODAL_ID,
            priority: 10,
            closable: !isForceRestricted,
            onClose: () => setIsOpen(false),
            content: (
                <IpRestrictionContent
                    onClose={() => {
                        setIsOpen(false)
                    }}
                    ip={ip}
                    showConfirmButton={!isForceRestricted}
                />
            ),
        })

        return () => {
            if (!isForceRestricted) {
                hideModal(IP_RESTRICTION_MODAL_ID)
            }
        }
    }, [hideModal, ip, isForceRestricted, isOpen, showModal])

    return null
}
