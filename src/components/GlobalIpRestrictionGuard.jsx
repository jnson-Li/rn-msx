import { useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'

import IpRestrictionModal from '@/components/IpRestrictionModal'

const IP_RESTRICTED_COUNTRY_CODES = ['US', 'HK']
const SESSION_STARTED_AT = Date.now()

let hasShownThisSession = false

export default function GlobalIpRestrictionGuard({ enabled = true }) {
    const hasShownThisMountRef = useRef(false)
    const [isOpen, setIsOpen] = useState(false)
    const { regionLocationDetail, regionLocationFetchedAt } = useSelector((state) => state.appFlags)

    useEffect(() => {
        if (!enabled) {
            setIsOpen(false)
        }
    }, [enabled])

    useEffect(() => {
        if (!enabled) return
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
    }, [enabled, regionLocationDetail, regionLocationFetchedAt])

    return (
        <IpRestrictionModal
            isOpen={isOpen}
            onClose={() => setIsOpen(false)}
            ip={
                typeof regionLocationDetail?.ip === 'string' && regionLocationDetail.ip
                    ? regionLocationDetail.ip
                    : undefined
            }
        />
    )
}
