import React, { useCallback, useEffect, useMemo, useRef } from 'react'
import {
    View,
    Text,
    Pressable,
    StyleSheet,
    ActivityIndicator,
    Keyboard,
    TouchableWithoutFeedback,
    type TextStyle,
} from 'react-native'
import * as Clipboard from 'expo-clipboard'
import { useTranslation } from 'react-i18next'

import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import BottomCard from '@/components/BottomCard'
import FormInput from '@/components/FormInput'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import {
    getTransferAuthModalColors,
    type TransferAuthModalThemeMode,
} from './transferAuthModalTheme'
import type {
    AppDisplayInfo,
    TransferAuthRequest,
    TransferDisplayInfo,
    TransferPrecheckResult,
} from './types'

type BottomCardRef = {
    open: () => void
    close: () => void
}

const TypedBottomCard = BottomCard as React.ComponentType<
    React.PropsWithChildren<{
        ref?: React.Ref<BottomCardRef>
        name?: string
        scrollEnabled?: boolean
        clickisable?: boolean
        handleDismiss?: () => void
        handleChanges?: (isOpen: boolean, index?: number) => void
        themeOverride?: TransferAuthModalThemeMode
    }>
>

interface TransferAuthModalProps {
    visible: boolean
    appInfo?: AppDisplayInfo | null
    request: TransferAuthRequest | null
    displayInfo: TransferDisplayInfo | null
    precheckLoading: boolean
    loading: boolean
    precheckResult: TransferPrecheckResult | null
    verificationCode: string
    errorMessage: string
    onVerificationCodeChange: (code: string) => void
    onConfirm: () => void
    onCancel: () => void
    onDismissComplete?: () => void
    theme?: TransferAuthModalThemeMode
}

function SummaryRow({
    label,
    value,
    labelStyle,
    valueStyle,
    amountStyle,
}: {
    label: string
    value: string
    labelStyle: TextStyle
    valueStyle: TextStyle
    amountStyle?: TextStyle
}) {
    return (
        <View style={baseStyles.row}>
            <Text style={labelStyle}>{label}</Text>
            <Text style={[valueStyle, amountStyle]} numberOfLines={1}>
                {value}
            </Text>
        </View>
    )
}

export function TransferAuthModal({
    visible,
    appInfo,
    request,
    displayInfo,
    precheckLoading,
    loading,
    precheckResult,
    verificationCode,
    errorMessage,
    onVerificationCodeChange,
    onConfirm,
    onCancel,
    onDismissComplete,
    theme = 'dark',
}: TransferAuthModalProps) {
    const { t } = useTranslation()
    const bottomCardRef = useRef<BottomCardRef | null>(null)
    const presentedRef = useRef(false)
    const presentedReadyRef = useRef(false)
    const pendingCloseRef = useRef(false)
    const skipDismissCancelRef = useRef(false)
    const colors = useMemo(() => getTransferAuthModalColors(theme), [theme])

    const themedStyles = useMemo(
        () =>
            StyleSheet.create({
                title: {
                    ...baseStyles.title,
                    color: colors.title,
                },
                precheckLoadingText: {
                    ...baseStyles.precheckLoadingText,
                    color: colors.secondaryText,
                },
                summary: {
                    ...baseStyles.summary,
                    backgroundColor: colors.summaryBackground,
                },
                label: {
                    ...baseStyles.label,
                    color: colors.secondaryText,
                },
                value: {
                    ...baseStyles.value,
                    color: colors.primaryText,
                },
                amount: {
                    ...baseStyles.amount,
                },
                blockedBox: {
                    ...baseStyles.blockedBox,
                    backgroundColor: colors.blockedBackground,
                    borderColor: colors.blockedBorder,
                },
                blockedTitle: {
                    ...baseStyles.blockedTitle,
                    color: colors.blockedTitle,
                },
                blockedText: {
                    ...baseStyles.blockedText,
                    color: colors.blockedText,
                },
                bullet: {
                    ...baseStyles.bullet,
                    color: colors.mutedText,
                },
                tipText: {
                    ...baseStyles.tipText,
                    color: colors.mutedText,
                },
                errorText: {
                    ...baseStyles.errorText,
                    color: colors.blockedText,
                },
            }),
        [colors],
    )

    const formInputStyles = useMemo(
        () => ({
            container: {
                marginBottom: proportionalVerticalScale(20),
            },
            label: {
                fontSize: proportionalFontScale(14),
                lineHeight: proportionalVerticalScale(20),
                color: colors.formLabel,
            },
            inputWrapper: {
                minHeight: proportionalVerticalScale(48),
                borderRadius: proportionalScale(12),
                paddingHorizontal: proportionalScale(12),
                backgroundColor: 'transparent',
            },
            inputText: {
                fontSize: proportionalFontScale(14),
                lineHeight: proportionalVerticalScale(20),
                color: colors.formInputText,
            },
            rightSlot: {
                minWidth: proportionalScale(52),
            },
        }),
        [colors],
    )

    const title =
        request?.type === 'deposit' ? t('xcard_confirm_recharge') : t('stonks_withdraw_confirm')
    const riskTips = [t('web_game_transfer_default_tip_1'), t('web_game_transfer_default_tip_2')]
    const securityVerification = precheckResult?.securityVerification
    const isBlocked = precheckResult != null && !precheckResult.canConfirm
    const blockedReason = precheckResult?.blockReason ?? securityVerification?.blockedReason ?? ''

    const blockedMessage = useMemo(() => {
        if (blockedReason === '2fa_not_enabled') {
            return t('web_game_transfer_2fa_required')
        }
        if (blockedReason === 'security_changed_within_24h') {
            return t('web_game_transfer_security_changed')
        }
        return blockedReason || t('web_game_transfer_blocked_default')
    }, [blockedReason, t])
    const needs2FA =
        securityVerification?.required &&
        securityVerification.verificationType === 'totp_2fa' &&
        !isBlocked
    const codeValid = !needs2FA || /^\d{6}$/.test(verificationCode)
    const confirmDisabled = loading || precheckLoading || isBlocked || !codeValid
    const transferTargetName = t('web_game_ai_quant_deposit')
    // request?.type === 'deposit'
    //     ? (appInfo?.extraInfo?.displayName ?? request?.appId ?? '')
    //     : t('web_game_msx_account')

    useEffect(() => {
        if (visible) {
            skipDismissCancelRef.current = false
            pendingCloseRef.current = false
            if (!presentedRef.current) {
                presentedRef.current = true
                presentedReadyRef.current = false
                bottomCardRef.current?.open()
            }
            return
        }

        if (!presentedRef.current) return

        // 自动提交太快时，present 还没完成就 dismiss 会把弹层卡在空内容上
        if (presentedReadyRef.current) {
            skipDismissCancelRef.current = true
            bottomCardRef.current?.close()
            return
        }

        pendingCloseRef.current = true
        const timer = setTimeout(() => {
            if (!pendingCloseRef.current) return
            pendingCloseRef.current = false
            skipDismissCancelRef.current = true
            bottomCardRef.current?.close()
        }, 400)
        return () => clearTimeout(timer)
    }, [visible])

    useEffect(() => {
        return () => {
            skipDismissCancelRef.current = true
            presentedRef.current = false
            bottomCardRef.current?.close()
        }
    }, [])

    const handleDismiss = useCallback(() => {
        presentedRef.current = false
        presentedReadyRef.current = false
        pendingCloseRef.current = false
        if (!skipDismissCancelRef.current) {
            onCancel()
        }
        skipDismissCancelRef.current = false
        onDismissComplete?.()
    }, [onCancel, onDismissComplete])

    const handleChanges = useCallback((isOpen: boolean) => {
        if (!isOpen) return
        presentedReadyRef.current = true
        if (!pendingCloseRef.current) return
        pendingCloseRef.current = false
        skipDismissCancelRef.current = true
        requestAnimationFrame(() => {
            bottomCardRef.current?.close()
        })
    }, [])

    const handlePaste = useCallback(async () => {
        try {
            const clipboardText = await Clipboard.getStringAsync()
            onVerificationCodeChange(clipboardText.replace(/\D/g, '').slice(0, 6))
        } catch (err) {
            console.warn('[TransferAuthModal] paste failed:', err)
        }
    }, [onVerificationCodeChange])

    return (
        <TypedBottomCard
            ref={bottomCardRef}
            name="transfer-auth-modal"
            scrollEnabled={false}
            clickisable={!loading}
            handleDismiss={handleDismiss}
            handleChanges={handleChanges}
            themeOverride={theme}
        >
            <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
                <View style={baseStyles.content}>
                    <Text style={themedStyles.title}>{title}</Text>
                    {precheckLoading ? (
                        <View style={baseStyles.precheckLoader}>
                            <ActivityIndicator size="small" color={colors.loader} />
                            <Text style={themedStyles.precheckLoadingText}>
                                {t('web_game_transfer_precheck_loading')}
                            </Text>
                        </View>
                    ) : (
                        <>
                            {request ? (
                                <View style={themedStyles.summary}>
                                    <SummaryRow
                                        label={t('web_game_transfer_amount')}
                                        value={`${request.amount} ${request.asset}`}
                                        labelStyle={themedStyles.label}
                                        valueStyle={themedStyles.value}
                                        amountStyle={themedStyles.amount}
                                    />
                                    <SummaryRow
                                        label={t('web_game_transfer_to')}
                                        value={transferTargetName}
                                        labelStyle={themedStyles.label}
                                        valueStyle={themedStyles.value}
                                    />
                                    <SummaryRow
                                        label={t('web_game_transfer_order_no')}
                                        value={request.outOrderNo}
                                        labelStyle={themedStyles.label}
                                        valueStyle={themedStyles.value}
                                    />
                                </View>
                            ) : null}

                            {isBlocked ? (
                                <View style={themedStyles.blockedBox}>
                                    <Text style={themedStyles.blockedTitle}>
                                        {t('web_game_transfer_blocked_title')}
                                    </Text>
                                    <Text style={themedStyles.blockedText}>{blockedMessage}</Text>
                                </View>
                            ) : (
                                <>
                                    <View style={baseStyles.tips}>
                                        {riskTips.map((tip, index) => (
                                            <View key={index} style={baseStyles.tipRow}>
                                                <Text style={themedStyles.bullet}>·</Text>
                                                <Text style={themedStyles.tipText}>{tip}</Text>
                                            </View>
                                        ))}
                                    </View>

                                    {needs2FA ? (
                                        <FormInput
                                            label={t('web_game_transfer_totp_label')}
                                            value={verificationCode}
                                            onChangeText={(text) =>
                                                onVerificationCodeChange(
                                                    text.replace(/\D/g, '').slice(0, 6),
                                                )
                                            }
                                            placeholder={t('web_game_transfer_totp_placeholder')}
                                            placeholderTextColor={colors.formPlaceholder}
                                            keyboardType="number-pad"
                                            maxLength={6}
                                            editable={!loading}
                                            autoFocus
                                            borderColor={colors.formBorder}
                                            focusedBorderColor={colors.formBorderFocused}
                                            labelStyle={formInputStyles.label}
                                            inputWrapperClassName="bg-transparent"
                                            inputWrapperStyle={formInputStyles.inputWrapper}
                                            inputStyle={formInputStyles.inputText}
                                            rightSlotStyle={formInputStyles.rightSlot}
                                            containerStyle={formInputStyles.container}
                                            rightIcon={
                                                <Pressable onPress={handlePaste} disabled={loading}>
                                                    <AppText
                                                        style={{ color: colors.pasteLink }}
                                                        fontFamily="medium"
                                                    >
                                                        {t('web_game_transfer_paste')}
                                                    </AppText>
                                                </Pressable>
                                            }
                                        />
                                    ) : null}

                                    {errorMessage ? (
                                        <Text style={themedStyles.errorText}>{errorMessage}</Text>
                                    ) : null}
                                </>
                            )}
                        </>
                    )}

                    {request?.type === 'deposit' ? (
                        <View style={baseStyles.actions}>
                            <AppButton
                                type="darkgray"
                                themeOverride={theme}
                                className="flex-1 rounded-full"
                                style={baseStyles.actionBtn}
                                disabled={loading}
                                onPress={onCancel}
                            >
                                {displayInfo?.cancelText ?? t('colisting_general_btn_cancel')}
                            </AppButton>

                            {!isBlocked ? (
                                <AppButton
                                    type="contrast"
                                    themeOverride={theme}
                                    className="flex-1 rounded-full"
                                    style={baseStyles.actionBtn}
                                    loading={loading}
                                    disabled={confirmDisabled}
                                    onPress={onConfirm}
                                >
                                    {displayInfo?.confirmText ?? t('web_game_transfer_confirm')}
                                </AppButton>
                            ) : null}
                        </View>
                    ) : !isBlocked ? (
                        <View style={baseStyles.autoSubmitLoader}>
                            <ActivityIndicator size="small" color={colors.loader} />
                        </View>
                    ) : null}
                </View>
            </TouchableWithoutFeedback>
        </TypedBottomCard>
    )
}

const baseStyles = StyleSheet.create({
    content: {
        paddingBottom: proportionalVerticalScale(8),
    },
    title: {
        fontSize: proportionalFontScale(18),
        fontWeight: '600',
        textAlign: 'center',
        marginBottom: proportionalVerticalScale(20),
    },
    precheckLoader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginVertical: proportionalVerticalScale(32),
        gap: proportionalScale(10),
    },
    precheckLoadingText: {
        fontSize: proportionalFontScale(14),
    },
    summary: {
        paddingHorizontal: proportionalScale(16),
        paddingVertical: proportionalVerticalScale(16),
        borderRadius: proportionalScale(16),
        marginBottom: proportionalVerticalScale(12),
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: proportionalVerticalScale(14),
        gap: proportionalScale(12),
    },
    label: {
        fontSize: proportionalFontScale(14),
    },
    value: {
        flex: 1,
        textAlign: 'right',
        fontSize: proportionalFontScale(14),
        fontWeight: '500',
    },
    amount: {
        fontSize: proportionalFontScale(16),
        fontWeight: '600',
    },
    blockedBox: {
        marginTop: proportionalVerticalScale(4),
        marginBottom: proportionalVerticalScale(12),
        paddingHorizontal: proportionalScale(14),
        paddingVertical: proportionalVerticalScale(14),
        borderRadius: proportionalScale(12),
        borderWidth: 1,
    },
    blockedTitle: {
        fontSize: proportionalFontScale(14),
        fontWeight: '700',
        marginBottom: proportionalVerticalScale(6),
    },
    blockedText: {
        fontSize: proportionalFontScale(13),
    },
    tips: {
        marginBottom: proportionalVerticalScale(16),
    },
    tipRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: proportionalVerticalScale(4),
    },
    bullet: {
        fontSize: proportionalFontScale(14),
        marginRight: proportionalScale(4),
        lineHeight: proportionalVerticalScale(20),
    },
    tipText: {
        flex: 1,
        fontSize: proportionalFontScale(12),
    },
    errorText: {
        marginTop: proportionalVerticalScale(-8),
        marginBottom: proportionalVerticalScale(12),
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalVerticalScale(18),
    },
    autoSubmitLoader: {
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: proportionalVerticalScale(48),
        marginTop: proportionalVerticalScale(8),
    },
    actions: {
        flexDirection: 'row',
        gap: proportionalScale(12),
        marginTop: proportionalVerticalScale(8),
    },
    actionBtn: {
        height: proportionalVerticalScale(48),
    },
})
