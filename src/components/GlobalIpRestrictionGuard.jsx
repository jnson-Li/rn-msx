import { useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'

import { IpRestrictionContent } from '@/components/IpRestrictionModal'
import { useModalStack } from '@/components/ModalStackProvider'

const IP_RESTRICTED_COUNTRY_CODES = ['US', 'HK']
const SESSION_STARTED_AT = Date.now()
const IP_RESTRICTION_MODAL_ID = 'ip-restriction'

let hasShownThisSession = false

export default function GlobalIpRestrictionGuard({ enabled = true }) {
    const hasShownThisMountRef = useRef(false)
    const [isOpen, setIsOpen] = useState(false)
    const { regionLocationDetail, regionLocationFetchedAt } = useSelector((state) => state.appFlags)
    const { showModal, hideModal } = useModalStack()
    const isEnabled = enabled
    const ip =
        typeof regionLocationDetail?.ip === 'string' && regionLocationDetail.ip
            ? regionLocationDetail.ip
            : undefined

    useEffect(() => {
        if (!isEnabled) {
            setIsOpen(false)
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

        if (!shouldBlockByIpRestriction) return

        hasShownThisMountRef.current = true
        hasShownThisSession = true
        setIsOpen(true)
    }, [isEnabled, regionLocationDetail, regionLocationFetchedAt])

    useEffect(() => {
        if (!isOpen) {
            hideModal(IP_RESTRICTION_MODAL_ID)
            return
        }

        showModal({
            id: IP_RESTRICTION_MODAL_ID,
            priority: 10,
            closable: true,
            onClose: () => setIsOpen(false),
            content: (
                <IpRestrictionContent
                    onClose={() => {
                        setIsOpen(false)
                    }}
                    ip={ip}
                />
            ),
        })

        return () => {
            hideModal(IP_RESTRICTION_MODAL_ID)
        }
    }, [hideModal, ip, isOpen, showModal])

    return null
}
