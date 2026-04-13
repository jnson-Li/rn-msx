import { useCallback, useRef } from 'react'
import { NativeModules } from 'react-native'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
// import SNSMobileSDK from '@sumsub/react-native-mobilesdk-module'
import { sumsubKycGenToken, sumsubKycStatus } from '@/api/auth.js'
import { useToast } from '@/hooks/useToast.jsx'

function pickSumsubAccessToken(resData) {
    if (resData == null) return ''
    if (typeof resData === 'string') return resData
    return resData.token ?? resData.accessToken ?? resData.access_token ?? ''
}

function getKycPassed(res) {
    if (res?.extra?.code !== 0) return false
    const data = res?.data
    if (data === 2 || data === true) return true
    if (typeof data === 'object' && data) {
        if (data.passed === true) return true
        if (data.status === 2) return true
        const statusText = String(
            data.reviewStatus ?? data.statusText ?? data.result ?? data.status ?? '',
        ).toLowerCase()
        if (statusText.includes('approved') || statusText.includes('pass')) return true
    }
    return false
}

function mapLangToSumsubLocale(langId) {
    const lang = String(langId || 'en').toLowerCase()
    if (lang.startsWith('zh')) return 'zh'
    if (lang.startsWith('ja')) return 'ja'
    if (lang.startsWith('ko')) return 'ko'
    if (lang.startsWith('ru')) return 'ru'
    if (lang.startsWith('es')) return 'es'
    if (lang.startsWith('pt')) return 'pt'
    return 'en'
}

export function useSumsubKyc(options = {}) {
    const { levelName = 'id-only', debug = false } = options
    const toast = useToast()
    const { t } = useTranslation()
    const { language } = useSelector((state) => state.user)

    const sdkRef = useRef(null)
    const launchingRef = useRef(false)
    const hasNativeModule = !!NativeModules?.SNSMobileSDKModule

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
        try {
            const statusRes = await sumsubKycStatus()
            if (getKycPassed(statusRes)) return true
        } catch (error) {
            console.warn('sumsubKycStatus failed, fallback to sdk launch:', error)
        }

        try {
            await openSumsubKyc()
            const recheck = await sumsubKycStatus()
            if (getKycPassed(recheck)) {
                return true
            }

            toast?.show?.({
                message: t('security_kyc_verification'),
                type: 'warning',
            })
            return false
        } catch (error) {
            console.error('Sumsub KYC launch failed:', error)
            toast?.show?.({
                message: error?.message || t('security_kyc_verification'),
                type: 'error',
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

