import type { TransferAuthModalThemeMode } from './transferAuthModalTheme'

export type OAuthModalThemeMode = TransferAuthModalThemeMode

export interface OAuthModalColors {
    overlay: string
    privacyCard: string
    privacyTitle: string
    privacyContent: string
    privacyCancelBg: string
    privacyCancelText: string
    privacyConfirmBg: string
    privacyConfirmText: string
    loader: string
    oauthCard: string
    oauthTitle: string
    oauthSubtitle: string
    oauthPermText: string
    oauthBullet: string
    oauthDescription: string
    oauthTip: string
    oauthCancelBg: string
    oauthCancelText: string
    oauthConfirmBg: string
    oauthConfirmText: string
    iconPlaceholderBg: string
}

export const OAUTH_MODAL_THEMES: Record<OAuthModalThemeMode, OAuthModalColors> = {
    dark: {
        overlay: 'rgba(0,0,0,0.72)',
        privacyCard: '#1A1A1A',
        privacyTitle: '#FFFFFF',
        privacyContent: 'rgba(255,255,255,0.72)',
        privacyCancelBg: '#333333',
        privacyCancelText: '#FFFFFF',
        privacyConfirmBg: '#BCFF2F',
        privacyConfirmText: '#000000',
        loader: '#000000',
        oauthCard: '#1A1A1A',
        oauthTitle: '#FFFFFF',
        oauthSubtitle: 'rgba(255,255,255,0.55)',
        oauthPermText: 'rgba(255,255,255,0.72)',
        oauthBullet: '#BCFF2F',
        oauthDescription: 'rgba(255,255,255,0.45)',
        oauthTip: 'rgba(255,255,255,0.45)',
        oauthCancelBg: '#333333',
        oauthCancelText: '#FFFFFF',
        oauthConfirmBg: '#BCFF2F',
        oauthConfirmText: '#000000',
        iconPlaceholderBg: '#BCFF2F',
    },
    light: {
        overlay: 'rgba(0,0,0,0.5)',
        privacyCard: '#FFFFFF',
        privacyTitle: '#000000',
        privacyContent: '#626262',
        privacyCancelBg: '#F3F4F6',
        privacyCancelText: '#626262',
        privacyConfirmBg: '#B9F736',
        privacyConfirmText: '#FFFFFF',
        loader: '#FFFFFF',
        oauthCard: '#FFFFFF',
        oauthTitle: '#111111',
        oauthSubtitle: '#666666',
        oauthPermText: '#333333',
        oauthBullet: '#55B813',
        oauthDescription: '#999999',
        oauthTip: '#AAAAAA',
        oauthCancelBg: '#F3F4F6',
        oauthCancelText: '#555555',
        oauthConfirmBg: '#55B813',
        oauthConfirmText: '#FFFFFF',
        iconPlaceholderBg: '#55B813',
    },
}

export function getOAuthModalColors(theme: OAuthModalThemeMode = 'dark'): OAuthModalColors {
    return OAUTH_MODAL_THEMES[theme]
}
