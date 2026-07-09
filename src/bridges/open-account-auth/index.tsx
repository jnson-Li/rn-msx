import React, { useCallback, useEffect, useRef, useState } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'

import { OAuthModal } from '@/views/web-game/sdk/OAuthModal'
import {
    agreePrivacyAgreement,
    fetchAppDetail,
    fetchAuthorizeCode,
    fetchPrivacyAgreementStatus,
    OpenPlatformError,
} from '@/views/web-game/sdk/openPlatformClient'
import { getWebAuthDomain, validateUrlAgainstWebAuthDomain } from '@/views/web-game/sdk/webAuthDomain'
import type {
    AppDisplayInfo,
    OpenPlatformConfig,
    PrivacyAgreementStatus,
} from '@/views/web-game/sdk/types'

const BASE_API_URL = (process.env.EXPO_PUBLIC_VITE_API_PATH ?? '').replace(/\/+$/, '')

const OPEN_PLATFORM_CONFIG: OpenPlatformConfig = {
    baseUrl: `${BASE_API_URL}/open-api`,
    authorizePath: '/oauth/authorize',
    appDetailPath: '/apps',
    privacyAgreementPath: '/apps',
}

type ModalMode = 'oauth' | 'privacy'

type ModalState = {
    visible: boolean
    mode: ModalMode
    appInfo: AppDisplayInfo | null
    loading: boolean
}

export interface OpenAccountAuthRequest {
    appId: string
    redirectUri?: string
    state?: string
}

export interface OpenAccountAuthResult {
    code: string
    autoLogin?: boolean
}

export interface OpenAccountAuthBridge {
    requestOpenAccountAuth(request: OpenAccountAuthRequest): Promise<OpenAccountAuthResult>
}

export class OpenAccountAuthBridgeError extends Error {
    constructor(
        public readonly code: string,
        message: string,
        public readonly statusCode?: number,
    ) {
        super(message)
        this.name = 'OpenAccountAuthBridgeError'
    }
}

type RequestHandler = (request: OpenAccountAuthRequest) => Promise<OpenAccountAuthResult>

type PendingAuth = {
    request: OpenAccountAuthRequest
    appInfo: AppDisplayInfo
    resolve: (result: OpenAccountAuthResult) => void
    reject: (error: OpenAccountAuthBridgeError) => void
}

let currentRequestHandler: RequestHandler | null = null

function registerOpenAccountAuthHandler(handler: RequestHandler | null) {
    currentRequestHandler = handler
}

export const openAccountAuthBridge: OpenAccountAuthBridge = {
    requestOpenAccountAuth(request) {
        if (!currentRequestHandler) {
            return Promise.reject(
                new OpenAccountAuthBridgeError(
                    'BRIDGE_NOT_READY',
                    'OpenAccountAuthBridge 尚未初始化',
                ),
            )
        }

        return currentRequestHandler(request)
    },
}

export function requestOpenAccountAuth(
    request: OpenAccountAuthRequest,
): Promise<OpenAccountAuthResult> {
    return openAccountAuthBridge.requestOpenAccountAuth(request)
}

async function getSession(): Promise<string> {
    const token = await AsyncStorage.getItem('token')
    return token ?? ''
}

function normalizeRequest(request: OpenAccountAuthRequest): OpenAccountAuthRequest {
    const appId = request?.appId?.trim()
    if (!appId) {
        throw new OpenAccountAuthBridgeError('INVALID_REQUEST', 'appId is required')
    }

    return {
        appId,
        ...(request.redirectUri?.trim() ? { redirectUri: request.redirectUri.trim() } : {}),
        ...(request.state ? { state: request.state } : {}),
    }
}

function toBridgeError(err: unknown, fallbackMessage: string): OpenAccountAuthBridgeError {
    if (err instanceof OpenAccountAuthBridgeError) {
        return err
    }
    if (err instanceof OpenPlatformError) {
        return new OpenAccountAuthBridgeError('OPEN_PLATFORM_ERROR', err.message, err.statusCode)
    }

    return new OpenAccountAuthBridgeError(
        'UNKNOWN_ERROR',
        (err as Error)?.message || fallbackMessage,
    )
}

interface OpenAccountAuthProviderProps {
    children: React.ReactNode
}

export function OpenAccountAuthProvider({ children }: OpenAccountAuthProviderProps) {
    const { t } = useTranslation()
    const theme = useSelector((state: { user?: { theme?: string } }) => state.user?.theme)
    const modalTheme = theme === 'light' ? 'light' : 'dark'
    const pendingRef = useRef<PendingAuth | null>(null)
    const [modal, setModal] = useState<ModalState>({
        visible: false,
        mode: 'oauth',
        appInfo: null,
        loading: false,
    })

    const resetModal = useCallback(() => {
        setModal({ visible: false, mode: 'oauth', appInfo: null, loading: false })
        pendingRef.current = null
    }, [])

    const authorize = useCallback(async (request: OpenAccountAuthRequest) => {
        const session = await getSession()
        return fetchAuthorizeCode(OPEN_PLATFORM_CONFIG, {
            appId: request.appId,
            session,
            redirectUri: request.redirectUri,
        })
    }, [])

    const buildAppInfo = useCallback(
        async (appId: string): Promise<AppDisplayInfo> => {
            const detail = await fetchAppDetail(OPEN_PLATFORM_CONFIG, appId)
            return {
                ...detail,
                permissions: [
                    t('web_game_oauth_perm_openid'),
                    t('web_game_oauth_perm_privacy'),
                ],
            }
        },
        [t],
    )

    const validateRedirectUri = useCallback(
        (request: OpenAccountAuthRequest, appInfo: AppDisplayInfo) => {
            if (!request.redirectUri) return

            const check = validateUrlAgainstWebAuthDomain(
                request.redirectUri,
                getWebAuthDomain(appInfo.extraInfo),
            )
            if (check.ok) return

            const message =
                check.code === 'invalid_url'
                    ? t('web_game_invalid_url')
                    : t('web_game_domain_unauthorized', { hostname: check.hostname ?? '' })
            throw new OpenAccountAuthBridgeError('INVALID_REDIRECT_URI', message)
        },
        [t],
    )

    const resolveWithAuthorize = useCallback(
        async (pending: PendingAuth) => {
            try {
                const result = await authorize(pending.request)
                resetModal()
                pending.resolve(result)
            } catch (err) {
                resetModal()
                pending.reject(toBridgeError(err, t('web_game_oauth_failed')))
            }
        },
        [authorize, resetModal, t],
    )

    const showPrivacyAgreement = useCallback(
        (pending: PendingAuth, status: PrivacyAgreementStatus) => {
            pendingRef.current = pending
            setModal({
                visible: true,
                mode: 'privacy',
                appInfo: {
                    ...pending.appInfo,
                    extraInfo: {
                        ...(pending.appInfo.extraInfo ?? {}),
                        privacyAgreement: {
                            enabled: true,
                            title:
                                status.title ||
                                pending.appInfo.extraInfo?.privacyAgreement?.title ||
                                t('web_game_privacy_title'),
                            content:
                                status.content ||
                                pending.appInfo.extraInfo?.privacyAgreement?.content ||
                                '',
                        },
                    },
                },
                loading: false,
            })
        },
        [t],
    )

    const continueAfterPrivacyCheck = useCallback(
        async (pending: PendingAuth) => {
            const privacyAgreement = pending.appInfo.extraInfo?.privacyAgreement
            if (privacyAgreement?.enabled !== true) {
                await resolveWithAuthorize(pending)
                return
            }

            try {
                const session = await getSession()
                const status = await fetchPrivacyAgreementStatus(OPEN_PLATFORM_CONFIG, {
                    appId: pending.request.appId,
                    session,
                })

                if (status.agreed) {
                    await resolveWithAuthorize(pending)
                    return
                }

                showPrivacyAgreement(pending, status)
            } catch (err) {
                resetModal()
                pending.reject(toBridgeError(err, t('web_game_privacy_status_failed')))
            }
        },
        [resetModal, resolveWithAuthorize, showPrivacyAgreement, t],
    )

    const requestOpenAccountAuth = useCallback(
        async (rawRequest: OpenAccountAuthRequest): Promise<OpenAccountAuthResult> => {
            if (pendingRef.current) {
                throw new OpenAccountAuthBridgeError('AUTH_IN_PROGRESS', '授权流程正在进行中')
            }

            const request = normalizeRequest(rawRequest)
            const appInfo = await buildAppInfo(request.appId)
            validateRedirectUri(request, appInfo)

            return new Promise<OpenAccountAuthResult>((resolve, reject) => {
                const pending: PendingAuth = {
                    request,
                    appInfo,
                    resolve,
                    reject,
                }
                pendingRef.current = pending

                const autoLogin =
                    typeof appInfo.extraInfo?.autoLogin === 'boolean'
                        ? appInfo.extraInfo.autoLogin
                        : true

                if (autoLogin) {
                    setModal({ visible: false, mode: 'oauth', appInfo: null, loading: false })
                    void continueAfterPrivacyCheck(pending)
                    return
                }

                setModal({ visible: true, mode: 'oauth', appInfo, loading: false })
            })
        },
        [buildAppInfo, continueAfterPrivacyCheck, validateRedirectUri],
    )

    const handleConfirm = useCallback(async () => {
        const pending = pendingRef.current
        if (!pending) return

        setModal((prev) => ({ ...prev, loading: true }))

        if (modal.mode === 'privacy') {
            try {
                const session = await getSession()
                await agreePrivacyAgreement(OPEN_PLATFORM_CONFIG, {
                    appId: pending.request.appId,
                    session,
                })
                await resolveWithAuthorize(pending)
            } catch (err) {
                resetModal()
                pending.reject(toBridgeError(err, t('web_game_privacy_agree_failed')))
            }
            return
        }

        await continueAfterPrivacyCheck(pending)
    }, [continueAfterPrivacyCheck, modal.mode, resetModal, resolveWithAuthorize, t])

    const handleCancel = useCallback(() => {
        const pending = pendingRef.current
        resetModal()
        pending?.reject(new OpenAccountAuthBridgeError('USER_CANCELLED', '用户取消授权'))
    }, [resetModal])

    useEffect(() => {
        registerOpenAccountAuthHandler(requestOpenAccountAuth)
        return () => {
            registerOpenAccountAuthHandler(null)
        }
    }, [requestOpenAccountAuth])

    return (
        <>
            {children}
            <OAuthModal
                visible={modal.visible}
                mode={modal.mode}
                appInfo={modal.appInfo}
                loading={modal.loading}
                onConfirm={handleConfirm}
                onCancel={handleCancel}
                theme={modalTheme}
            />
        </>
    )
}
