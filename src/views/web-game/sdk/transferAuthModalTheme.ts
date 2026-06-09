export type TransferAuthModalThemeMode = 'dark' | 'light'

export interface TransferAuthModalColors {
    title: string
    secondaryText: string
    mutedText: string
    primaryText: string
    loader: string
    summaryBackground: string
    blockedBackground: string
    blockedBorder: string
    blockedTitle: string
    blockedText: string
    formLabel: string
    formInputText: string
    formPlaceholder: string
    formBorder: string
    formBorderFocused: string
    pasteLink: string
}

export const TRANSFER_AUTH_MODAL_THEMES: Record<
    TransferAuthModalThemeMode,
    TransferAuthModalColors
> = {
    dark: {
        title: '#FFFFFF',
        secondaryText: 'rgba(255,255,255,0.55)',
        mutedText: 'rgba(255,255,255,0.45)',
        primaryText: '#FFFFFF',
        loader: '#BCFF2F',
        summaryBackground: 'rgba(255,255,255,0.06)',
        blockedBackground: 'rgba(220,38,38,0.12)',
        blockedBorder: 'rgba(220,38,38,0.28)',
        blockedTitle: '#FCA5A5',
        blockedText: '#FECACA',
        formLabel: 'rgba(255,255,255,0.7)',
        formInputText: '#FFFFFF',
        formPlaceholder: '#999999',
        formBorder: 'rgba(255,255,255,0.16)',
        formBorderFocused: '#BCFF2F',
        pasteLink: '#BCFF2F',
    },
    light: {
        title: '#000000',
        secondaryText: '#626262',
        mutedText: '#8d8d8d',
        primaryText: '#000000',
        loader: '#55b813',
        summaryBackground: 'rgba(0,0,0,0.04)',
        blockedBackground: 'rgba(245,63,63,0.08)',
        blockedBorder: 'rgba(245,63,63,0.24)',
        blockedTitle: '#f53f3f',
        blockedText: '#626262',
        formLabel: '#626262',
        formInputText: '#000000',
        formPlaceholder: '#999999',
        formBorder: '#f2f2f2',
        formBorderFocused: '#55B813',
        pasteLink: '#55B813',
    },
}

export function getTransferAuthModalColors(
    theme: TransferAuthModalThemeMode = 'dark',
): TransferAuthModalColors {
    return TRANSFER_AUTH_MODAL_THEMES[theme]
}
