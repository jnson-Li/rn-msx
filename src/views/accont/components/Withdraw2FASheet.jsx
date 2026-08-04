import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { View, Pressable, StyleSheet, Keyboard } from 'react-native'
// 底部弹窗内部要用手势系统的 Pressable，才能和 BottomSheet 的手势正确协作，
// 用 react-native 自带的 Pressable 点击有时会被手势吞掉（时灵时不灵）
import { Pressable as GesturePressable } from 'react-native-gesture-handler'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { OtpInput } from 'react-native-otp-entry'
import * as Clipboard from 'expo-clipboard'
import BottomCard from '@/components/BottomCard'
import AppText from '@/components/AppText'
import AppButton from '@/components/AppButton'
import GoogleAuthenticatorIcon from '@/assets/icon/GoogleAuthenticatorIcon'
import { proportStyles } from '@/styles/proportStyles'
import { jsTheme } from '@/theme/jstheme'
import { proportionalScale, scale } from '@/utils/size-matters'

const CODE_LENGTH = 6
// 完整的验证码：正好 CODE_LENGTH 位纯数字
const FULL_CODE_REGEX = new RegExp(`^\\d{${CODE_LENGTH}}$`)

/**
 * 提现谷歌验证码底部弹窗
 *
 * 通过 `visible` 命令式地开/关底部弹窗；验证码输入、粘贴、聚焦等交互都在内部完成，
 * 只通过回调把结果暴露给父组件：
 * - onCodeChange(code)  验证码变化（父组件用来提交接口）
 * - onConfirm()         点击「验证」
 * - onClose()           弹窗关闭（下滑关闭 / 父组件关闭）
 * - error / loading     由父组件根据接口结果驱动错误态与按钮 loading
 */
export default function Withdraw2FASheet({
    visible,
    error = false,
    loading = false,
    onCodeChange,
    onConfirm,
    onClose,
}) {
    const { t } = useTranslation()
    const theme = useSelector((state) => state.user.theme)
    const cardRef = useRef(null)
    const otpRef = useRef(null)
    const didMountRef = useRef(false)
    const [codeLength, setCodeLength] = useState(0)

    useEffect(() => {
        if (visible) {
            cardRef.current?.open()
        } else if (didMountRef.current) {
            // 首次挂载 visible=false 时不要调用 close()：
            // 在第一次 present() 之前调用 dismiss() 会让首次 open() 出现「打开即关闭」，
            // 表现为第一次点击不弹、第二次才弹。
            cardRef.current?.close()
        }
        didMountRef.current = true
    }, [visible])

    const handleSheetChange = useCallback((open) => {
        if (open) {
            // 等底部弹窗动画结束后再聚焦，避免 focus 被展示动画吞掉
            setTimeout(() => otpRef.current?.focus(), 250)
        }
    }, [])

    const handleTextChange = useCallback(
        (value) => {
            setCodeLength(value.length)
            onCodeChange?.(value)
        },
        [onCodeChange],
    )

    const handleDismiss = useCallback(() => {
        otpRef.current?.clear?.()
        setCodeLength(0)
        onClose?.()
    }, [onClose])

    const handlePaste = useCallback(async () => {
        try {
            const text = await Clipboard.getStringAsync()
            const code = (text || '').trim()
            // 仅当粘贴内容为完整的 6 位数字验证码时才填充，否则不予展示填充
            if (FULL_CODE_REGEX.test(code)) {
                otpRef.current?.setValue(code)
            }
        } catch (e) {
            console.log('read 2fa clipboard failed', e)
        }
    }, [])

    // 点击空白处收起键盘（只挂在非输入区域，避免误伤验证码输入框）
    const dismissKeyboard = useCallback(() => {
        Keyboard.dismiss()
    }, [])

    const otp = useMemo(() => {
        const palette = theme === 'dark' ? jsTheme.dark : jsTheme.light
        const errorColor = palette.colorTextHintError
        const activeColor = palette.colorTextGreenDeep
        return {
            focusColor: error ? errorColor : activeColor,
            theme: {
                containerStyle: {
                    gap: scale(8),
                },
                pinCodeContainerStyle: {
                    flex: 1,
                    height: scale(56),
                    borderRadius: scale(8),
                    backgroundColor: palette.colorBackgroundPrimary100,
                    borderColor: error ? errorColor : palette.colorBorderHeader3,
                },
                focusedPinCodeContainerStyle: {
                    borderColor: error ? errorColor : activeColor,
                },
                pinCodeTextStyle: {
                    fontSize: scale(18),
                    color: palette.colorText,
                },
            },
        }
    }, [theme, error])

    return (
        <BottomCard ref={cardRef} handleChanges={handleSheetChange} handleDismiss={handleDismiss}>
            <GesturePressable accessible={false} onPress={dismissKeyboard}>
                <View className="items-center" style={styles.descriptionContent}>
                    <GoogleAuthenticatorIcon size={scale(68)} />
                    <AppText
                        fontFamily="medium"
                        className="text-center leading-normal text-[--color-text]"
                        style={styles.codeTitle}
                    >
                        {t('account_asset_withdraw_2fa_title')}
                    </AppText>
                    <AppText
                        className="text-center leading-normal text-[--color-text-subtle]"
                        style={styles.codeDescription}
                    >
                        {t('account_asset_withdraw_2fa_desc')}
                    </AppText>
                </View>
            </GesturePressable>

            <OtpInput
                ref={otpRef}
                numberOfDigits={CODE_LENGTH}
                type="numeric"
                autoFocus={false}
                focusColor={otp.focusColor}
                onTextChange={handleTextChange}
                theme={otp.theme}
            />

            <View className="flex flex-row items-center" style={styles.pasteContent}>
                {error ? (
                    <AppText className="text-[--color-text-error]" style={styles.errorCode}>
                        {t('verification_code_error')}
                    </AppText>
                ) : null}
                <Pressable className="ml-auto" onPress={handlePaste}>
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text-up]"
                        style={styles.pasteButton}
                    >
                        {t('passkey_security_verification_paste')}
                    </AppText>
                </Pressable>
            </View>

            {/* 验证码与按钮之间的大片空白：点击收起键盘 */}
            <GesturePressable accessible={false} onPress={dismissKeyboard}>
                <View style={styles.dismissSpacer} />
            </GesturePressable>

            <AppButton
                type="contrast"
                className="rounded-full"
                style={styles.verityButton}
                textStyle={styles.verityButtonText}
                textClassName="font-medium"
                disabled={codeLength !== CODE_LENGTH}
                loading={loading}
                onPress={onConfirm}
            >
                {t('account_asset_withdraw_2fa_verify')}
            </AppButton>
        </BottomCard>
    )
}

const styles = StyleSheet.create({
    descriptionContent: {
        paddingTop: scale(16),
        paddingBottom: scale(32),
    },
    codeTitle: {
        fontSize: scale(16),
        marginTop: scale(12),
    },
    codeDescription: {
        fontSize: scale(12),
        marginTop: scale(6),
    },
    pasteButton: {
        fontSize: scale(14),
    },
    errorCode: {
        fontSize: scale(14),
    },
    pasteContent: {
        marginTop: scale(8),
    },
    // 原本是 pasteContent 的 marginBottom，改成独立占位块，让这块空白也能点击收起键盘
    dismissSpacer: {
        height: scale(172),
    },
    verifyButtonText: {
        fontSize: scale(16),
    },
    verifyButton: {
        height: scale(44),
    },
})
