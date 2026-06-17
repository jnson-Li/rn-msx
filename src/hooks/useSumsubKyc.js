import { useCallback, useRef } from 'react'
import { NativeModules } from 'react-native'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import SNSMobileSDK from '@sumsub/react-native-mobilesdk-module'
import { sumsubKycGenToken, sumsubKycStatusV2, userStatusKYC } from '@/api/auth.js'
import { useToast } from '@/hooks/useToast.jsx'

const KYC_STATUS = {
    PENDING: 1,
    PASSED: 2,
    REJECTED: 3,
    IN_PROGRESS: 4,
    RESUBMIT: 5,
    FINAL_REJECT: 6,
}

function pickSumsubAccessToken(resData) {
    if (resData == null) return ''
    if (typeof resData === 'string') return resData
    return resData.token ?? resData.accessToken ?? resData.access_token ?? ''
}

function extractKycStatus(res) {
    if (res?.extra?.code !== 0) return null
    const data = res?.data
    if (typeof data === 'number') return data
    if (typeof data === 'object' && data) {
        if (typeof data.status === 'number') return data.status
    }
    return null
}

/** 与后端约定：`sumsub_enable === false` 关闭 Sumsub；未返回字段则走原逻辑 */
function extractSumsubEnable(res) {
    if (res?.extra?.code !== 0) return undefined
    const data = res?.data
    if (typeof data === 'object' && data != null) {
        if ('sumsub_enable' in data) return data.sumsub_enable
    }
    return undefined
}

function isSumsubEnableOff(value) {
    return value === false || value === 'false'
}

function mapLangToSumsubLocale(langId) {
    const lang = String(langId || 'en').toLowerCase()
    if (lang.startsWith('zh_tw')) return 'zh-tw'
    if (lang.startsWith('zh')) return 'zh'
    if (lang.startsWith('ja')) return 'ja'
    if (lang.startsWith('ko')) return 'ko'
    if (lang.startsWith('ru')) return 'ru'
    if (lang.startsWith('es')) return 'es'
    if (lang.startsWith('pt')) return 'pt'
    return 'en'
}

export function useSumsubKyc(options = {}) {
    const { levelName = 'id-only', debug = false, type = 'spot' } = options
    const toast = useToast()
    const { t } = useTranslation()
    const { language } = useSelector((state) => state.user)

    const sdkRef = useRef(null)
    const launchingRef = useRef(false)
    const hasNativeModule = !!NativeModules?.SNSMobileSDKModule
    const KYC_STATUS_MESSAGE = {
        [KYC_STATUS.PASSED]: t('verified'),
        // [KYC_STATUS.IN_PROGRESS]: t('kyc_status_pending'),
        [KYC_STATUS.FINAL_REJECT]: t('kyc_status_final_reject'),
    }

    function getKycStatusMessage(status, fallback) {
        return KYC_STATUS_MESSAGE[status] || fallback
    }
    const fetchNewToken = useCallback(async () => {
        const res = await sumsubKycGenToken({ level_name: levelName })
        if (res?.extra?.code !== 0) {
            throw new Error(res?.extra?.msg || 'sumsub token error')
        }
        const token = pickSumsubAccessToken(res?.data)
        if (!token) throw new Error('sumsub token empty')
        return token
    }, [levelName])

    const closeSumsubKyc = useCallback(() => {
        try {
            sdkRef.current?.dismiss?.()
        } catch (error) {
            console.warn('sumsub dismiss failed:', error)
        } finally {
            sdkRef.current = null
        }
    }, [])

    const openSumsubKyc = useCallback(async () => {
        if (launchingRef.current) return null
        if (!hasNativeModule) {
            const err = new Error(
                'Sumsub native module not found. Please rebuild iOS/Android app (dev client), do not use Expo Go.',
            )
            console.error(err)
            throw err
        }
        launchingRef.current = true
        try {
            const token = await fetchNewToken()
            const sdk = SNSMobileSDK.init(token, fetchNewToken)
                .withLocale(mapLangToSumsubLocale(language?.id))
                .withDebug(!!debug)
                .withHandlers({
                    onStatusChanged: (event) => {
                        console.log('Sumsub status changed:', event)
                    },
                    onLog: (event) => {
                        console.log('Sumsub log:', event?.message || event)
                    },
                })
                .build()

            sdkRef.current = sdk
            const result = await sdk.launch()
            console.log('Sumsub launch result:', result)
            return result
        } finally {
            sdkRef.current = null
            launchingRef.current = false
        }
    }, [debug, fetchNewToken, hasNativeModule, language?.id])

    const ensureKycPassed = useCallback(async () => {
        let status = null
        let statusRes = null
        try {
            if (type === 'userCenter') {
                statusRes = await userStatusKYC()
            } else {
                statusRes = await sumsubKycStatusV2()
            }
            console.log('[ statusRes ] >', statusRes)
            status = extractKycStatus(statusRes)
        } catch (error) {
            console.warn('sumsubKycStatusV2 failed, fallback to sdk launch:', error)
        }

        if (isSumsubEnableOff(extractSumsubEnable(statusRes))) {
            return true
        }

        if (status === KYC_STATUS.PASSED) {
            if (type === 'userCenter') {
                toast?.show?.({
                    message: getKycStatusMessage(status, t('kyc_status_final_reject')),
                })
            }
            return true
        }

        if (status === KYC_STATUS.FINAL_REJECT) {
            toast?.show?.({
                message: getKycStatusMessage(status, t('kyc_status_final_reject')),
            })
            return false
        }
        let recheck = null
        try {
            await openSumsubKyc()
            if (type === 'userCenter') {
                recheck = await userStatusKYC()
            } else {
                recheck = await sumsubKycStatusV2()
            }
            if (isSumsubEnableOff(extractSumsubEnable(recheck))) {
                console.log('[ ensureKycPassed-recheck ] >', recheck)
                return true
            }
            const newStatus = extractKycStatus(recheck)
            console.log('[ ensureKycPassed-newStatus ] >', newStatus)
            if (newStatus === KYC_STATUS.PASSED) {
                toast?.show?.({
                    message: getKycStatusMessage(status, t('kyc_status_final_reject')),
                })
                return true
            }
            return false
        } catch (error) {
            console.error('Sumsub KYC launch failed:', error)
            toast?.show?.({
                message: error?.message || t('security_kyc_verification'),
            })
            return false
        }
    }, [openSumsubKyc, t, toast])

    return {
        ensureKycPassed,
        openSumsubKyc,
        closeSumsubKyc,
    }
}
