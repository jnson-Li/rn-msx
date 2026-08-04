import { useCallback, useState } from 'react'
import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import { scale } from '@/utils/size-matters'
import { ScrollView, StyleSheet, View } from 'react-native'
import * as Device from 'expo-device'
import { create as createPasskey } from 'react-native-passkeys'
import { useNavigation } from '@react-navigation/core'
import { useTranslation } from 'react-i18next'
import { registerBegin, registerFinish } from '@/api/pass-key'
import { useToast } from '@/hooks/useToast.jsx'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { PassKeyIcon, WarningIcon } from '@/assets/icon'
import { isPasskeyUserCancelled } from '@/utils/passkeySupport'

export default function VerifyAddNewPassKey() {
    const navigation = useNavigation()
    const toast = useToast()
    const insets = useSafeAreaInsets()
    const { t } = useTranslation()

    const [creating, setCreating] = useState(false)

    const handleCreatePassKey = useCallback(async () => {
        if (creating) return

        setCreating(true)
        try {
            const beginResponse = await registerBegin({ deviceName: Device.deviceName })
            if (beginResponse?.extra?.code !== 0) {
                navigation.popTo('PassKeys')
                toast.show({
                    message: beginResponse?.extra?.msg || t('passkey_bind_duplicate_device'),
                    type: 'error',
                })
                return
            }

            let credential
            try {
                const pk = beginResponse.data?.publicKey ?? beginResponse.data
                credential = await createPasskey(pk)
                if (!credential) return
            } catch (error) {
                // 用户取消（iOS 叉掉 Face ID 等）或 Android 创建失败（code 统一为 'Passkey Create'）：停留在当前页
                if (isPasskeyUserCancelled(error)) return

                // iOS 未录入 Face ID/Touch ID：库在弹窗前直接抛 ERR_BIOMETRIC，提示去系统设置录入
                if (error.code === 'ERR_BIOMETRIC') {
                    toast.show({ message: t('passkey_biometric_required'), type: 'error' })
                    return
                }

                toast.show({ message: t('passkey_create_fail'), type: 'error' })
                navigation.replace('PassKeyUnsupported')
                return
            }

            const finishResponse = await registerFinish({
                id: credential.id,
                rawId: credential.rawId,
                type: credential.type || 'public-key',
                response: {
                    clientDataJSON: credential.response.clientDataJSON,
                    attestationObject: credential.response.attestationObject,
                    transports: credential.response.transports,
                },
                authenticatorAttachment: credential.authenticatorAttachment,
                clientExtensionResults: credential.clientExtensionResults || {},
            })

            if (finishResponse?.extra?.code === 0) {
                navigation.popTo('PassKeys')
                toast.show({ message: t('passkey_bind_success'), type: 'success' })
            } else {
                navigation.popTo('PassKeys')
                toast.show({ message: JSON.stringify(finishResponse), type: 'error' })
            }
        } catch (error) {
            const code = error?.message
            if (code === 'UserCancelled') return
        } finally {
            setCreating(false)
        }
    }, [creating, navigation, toast, t])

    return (
        <View className="flex-1" style={{ paddingBottom: insets.bottom }}>
            <ScrollView className="flex-1" style={styles.content}>
                <AppText
                    className="text-[--color-text] leading-normal"
                    style={styles.title}
                    fontFamily="medium"
                >
                    {t('passkey_verify_passed_title')}
                </AppText>

                <View className="items-center" style={styles.iconContent}>
                    <PassKeyIcon />
                </View>

                <View
                    className="flex-row items-baseline border-[--color-border-line-more]"
                    style={styles.descriptionContent}
                >
                    <View style={styles.warningIcon}>
                        <WarningIcon />
                    </View>
                    <View className="flex-1">
                        <AppText className="text-[--color-text]" style={styles.description1}>
                            {t('passkey_storage_recommend_title')}
                        </AppText>
                        <AppText className="text-[--color-text-primary]">
                            {t('passkey_storage_recommend_desc')}
                        </AppText>
                    </View>
                </View>
            </ScrollView>

            <View style={styles.confirmButtonContent}>
                <AppButton
                    type="green"
                    disabled={creating}
                    onPress={handleCreatePassKey}
                    className="rounded-full"
                    style={styles.confirmButton}
                    textStyle={styles.confirmButtonText}
                >
                    {t('passkey_create_button')}
                </AppButton>
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    content: {
        paddingHorizontal: scale(20),
    },
    title: {
        fontSize: scale(28),
        marginVertical: scale(20),
    },
    descriptionContent: {
        padding: scale(12),
        borderWidth: scale(1),
        borderRadius: scale(12),
    },
    description1: {
        fontSize: scale(14),
        marginTop: scale(4),
    },
    description2: {
        fontSize: scale(12),
        lineHeight: 1.2,
    },
    warningIcon: {
        marginRight: scale(12),
    },
    iconContent: {
        paddingVertical: scale(24),
        marginVertical: scale(20),
    },
    confirmButtonContent: {
        paddingHorizontal: scale(16),
        paddingVertical: scale(10),
    },
    confirmButton: {
        height: scale(44),
    },
    confirmButtonText: {
        fontSize: scale(16),
    },
})
