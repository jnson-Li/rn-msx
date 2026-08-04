import { useCallback, useRef, useState } from 'react'
import {
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    StyleSheet,
    TextInput,
    View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useNavigation, useRoute } from '@react-navigation/core'
import { useTranslation } from 'react-i18next'
import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import { scale } from '@/utils/size-matters'
import { renamePasskey } from '@/api/pass-key'
import { useToast } from '@/hooks/useToast.jsx'

const styles = StyleSheet.create({
    content: {
        paddingHorizontal: scale(20),
        paddingTop: scale(16),
    },
    title: {
        fontSize: scale(16),
        fontWeight: '500',
        marginBottom: scale(20),
    },
    inputContent: {
        paddingHorizontal: scale(12),
        paddingVertical: scale(16),
        borderRadius: scale(7),
        marginBottom: scale(12),
    },
    input: {
        fontSize: scale(16),
        paddingVertical: 0,
        includeFontPadding: false,
    },
    validationContent: {},
    confirmButtonContent: {
        paddingHorizontal: scale(24),
        paddingVertical: scale(12),
    },
    confirmButton: {
        height: scale(44),
    },
    confirmButtonText: {
        fontSize: scale(16),
        fontWeight: '500',
    },
})

export default function EditPassKeyName() {
    const insets = useSafeAreaInsets()
    const route = useRoute()
    const navigation = useNavigation()
    const { t } = useTranslation()
    const toast = useToast()
    const defaultName = route.params?.name || ''
    const nameDraftRef = useRef(defaultName)
    const [name, setName] = useState(defaultName)
    const [saving, setSaving] = useState(false)
    const isInvalid = !name.trim() || name.length > 40

    const handleConfirm = useCallback(async () => {
        if (isInvalid || saving) return

        setSaving(true)
        try {
            const response = await renamePasskey({ id: route.params?.id, name: name.trim() })
            if (response?.extra?.code === 0) {
                toast.show({ message: t('passkey_edit_name_success'), type: 'success' })
                navigation.goBack()
            } else {
                toast.show({
                    message: response?.extra?.msg || t('passkey_edit_name_fail'),
                    type: 'error',
                })
            }
        } catch (error) {
            toast.show({ message: t('passkey_edit_name_fail'), type: 'error' })
        } finally {
            setSaving(false)
        }
    }, [isInvalid, saving, route.params?.id, name, toast, t, navigation])

    return (
        <KeyboardAvoidingView
            className="flex-1"
            style={{ paddingBottom: insets.bottom }}
            behavior={Platform.OS === 'ios' ? 'height' : 'padding'}
        >
            <Pressable className="flex-1" style={styles.content} onPress={Keyboard.dismiss}>
                <AppText className="text-[--color-text]" style={styles.title} fontFamily="medium">
                    {t('passkey_edit_name_title')}
                </AppText>
                <View className="bg-[--color-border-line]" style={styles.inputContent}>
                    <TextInput
                        className="text-[--color-text] font-medium"
                        defaultValue={name}
                        onChangeText={(text) => {
                            nameDraftRef.current = text
                            setName(text)
                        }}
                        style={styles.input}
                        returnKeyType="done"
                        onSubmitEditing={Keyboard.dismiss}
                    />
                </View>
                <View className="flex-row" style={styles.validationContent}>
                    {isInvalid && (
                        <AppText className="text-[--color-text-down]">
                            {t('passkey_edit_name_validation')}
                        </AppText>
                    )}
                    <AppText className="ml-auto text-[--color-text-subtle]">
                        {name.length}/40
                    </AppText>
                </View>
            </Pressable>
            <View style={styles.confirmButtonContent}>
                <AppButton
                    type="contrast"
                    className="rounded-full"
                    style={styles.confirmButton}
                    textStyle={styles.confirmButtonText}
                    onPress={handleConfirm}
                    disabled={isInvalid || saving}
                >
                    {t('passkey_edit_name_confirm')}
                </AppButton>
            </View>
        </KeyboardAvoidingView>
    )
}
