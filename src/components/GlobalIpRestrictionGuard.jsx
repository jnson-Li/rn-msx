import { useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'

import IpRestrictionModal from '@/components/IpRestrictionModal'

const IP_RESTRICTED_COUNTRY_CODES = ['US', 'HK']

export default function GlobalIpRestrictionGuard() {
    const sessionStartedAtRef = useRef(Date.now())
    const hasShownThisSessionRef = useRef(false)
    const [isOpen, setIsOpen] = useState(false)
    const { regionLocationDetail, regionLocationFetchedAt } = useSelector((state) => state.appFlags)

    useEffect(() => {
        if (hasShownThisSessionRef.current) return
        if (
            regionLocationFetchedAt == null ||
            regionLocationFetchedAt < sessionStartedAtRef.current
        ) {
            return
        }

        const normalizedRegionCountryCode = String(
            regionLocationDetail?.countryCode || '',
        ).toUpperCase()
        const shouldBlockByIpRestriction =
            regionLocationDetail?.isOpen === true &&
            IP_RESTRICTED_COUNTRY_CODES.includes(normalizedRegionCountryCode)

        if (!shouldBlockByIpRestriction) return

        hasShownThisSessionRef.current = true
        setIsOpen(true)
    }, [regionLocationDetail, regionLocationFetchedAt])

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
