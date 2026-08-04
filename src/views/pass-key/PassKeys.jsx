import { ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import AppText from '@/components/AppText'
import { useTranslation } from 'react-i18next'
import { useCallback, useRef, useState } from 'react'
import PassKeyItem from './components/PassKeyItem'
import EditPassKeyPopup from './components/EditPassKeyPopup'
import RemovePassKeyConfirmModal from './components/RemovePassKeyConfirmModal'
import AppButton from '@/components/AppButton'
import { Spinner } from '@/components/ui/spinner'
import { scale } from '@/utils/size-matters'
import { useFocusEffect, useNavigation } from '@react-navigation/core'
import { passkeyList, deletePasskey } from '@/api/pass-key'
import { useLocalAuth } from '@/hooks/useLocalAuth'
import { useToast } from '@/hooks/useToast.jsx'
import { Image } from 'expo-image'
import { useSelector } from 'react-redux'
import FolderDarkIcon from '@/assets/icon/pass-key/FolderDarkIcon.png'
import FolderLightIcon from '@/assets/icon/pass-key/FolderLightIcon.png'

// 通行密钥最多可添加数量，达到上限后禁用「添加」按钮
const PASSKEY_MAX_COUNT = 10

const styles = StyleSheet.create({
    header: {
        paddingHorizontal: scale(20),
        paddingVertical: scale(16),
    },
    accessKeyTitle: {
        fontSize: scale(28),
    },
    accessKeyCount: {
        fontSize: scale(12),
        marginTop: scale(6),
    },
    scrollContent: {
        flexGrow: 1,
    },
    submitContent: {
        paddingHorizontal: scale(16),
        paddingVertical: scale(10),
    },
    submitButton: {
        height: scale(44),
    },
    submitButtonText: {
        fontSize: scale(16),
        fontWeight: '500',
    },
    loadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0,0,0,0.3)',
    },
    folderIcon: {
        marginTop: scale(95),
        width: scale(160),
        height: scale(160),
    },
    noKeys: {
        marginTop: scale(12),
        fontSize: scale(12),
    },
})

export default function PassKeys() {
    const insets = useSafeAreaInsets()
    const navigation = useNavigation()
    const { t } = useTranslation()
    const toast = useToast()
    const { authentication } = useLocalAuth()
    const theme = useSelector((state) => state.user.theme)
    const editPassKeyPopupRef = useRef(null)

    const [keys, setKeys] = useState([])
    const [removeConfirmVisible, setRemoveConfirmVisible] = useState(false)
    const [selectedPassKey, setSelectedPassKey] = useState(null)
    const [removing, setRemoving] = useState(false)
    const [loading, setLoading] = useState(false)

    const fetchPassKeys = useCallback(async () => {
        setLoading(true)
        try {
            const response = await passkeyList()
            if (response?.extra?.code === 0) {
                setKeys(response?.data || [])
            }
        } catch (error) {
            console.error('[ fetchPassKeys error ]', error)
        } finally {
            setLoading(false)
        }
    }, [])

    useFocusEffect(
        useCallback(() => {
            fetchPassKeys()
        }, [fetchPassKeys]),
    )

    const handleRename = () => {
        navigation.navigate('EditPassKeyName', {
            id: selectedPassKey?.id,
            name: selectedPassKey?.name,
        })
    }

    const handleRemove = () => {
        setRemoveConfirmVisible(true)
    }

    const handleConfirmRemove = async () => {
        if (removing) return

        try {
            await authentication()
        } catch (error) {
            return
        }

        // 认证通过后立即关闭确认弹窗，避免删除接口请求期间弹窗仍停留在界面上
        setRemoveConfirmVisible(false)

        setRemoving(true)
        try {
            const response = await deletePasskey({ id: selectedPassKey?.id })
            if (response?.extra?.code === 0) {
                toast.show({ message: t('passkey_remove_success'), type: 'success' })
                fetchPassKeys()
            } else {
                toast.show({
                    message: response?.extra?.msg || t('passkey_remove_fail'),
                    type: 'error',
                })
            }
        } catch (error) {
            toast.show({ message: t('passkey_remove_fail'), type: 'error' })
        } finally {
            setRemoving(false)
        }
    }

    return (
        <View className="flex-1" style={{ paddingBottom: insets.bottom }}>
            <View style={styles.header}>
                <AppText
                    className="text-[--color-text] leading-normal"
                    style={styles.accessKeyTitle}
                    fontFamily="medium"
                >
                    {t('passkey_list_title')}
                </AppText>
                <AppText className="text-[--color-text-weak]" style={styles.accessKeyCount}>
                    {t('passkey_list_count', { count: keys.length })}
                </AppText>
            </View>
            <ScrollView className="flex-1" contentContainerStyle={styles.scrollContent}>
                {keys.length === 0 && !loading ? (
                    <View className="flex-1 items-center">
                        <Image
                            source={theme === 'dark' ? FolderDarkIcon : FolderLightIcon}
                            style={styles.folderIcon}
                        />
                        <AppText className="text-[--color-text-subtle]" style={styles.noKeys}>
                            {t('passkey_list_empty')}
                        </AppText>
                    </View>
                ) : (
                    keys.map((passkeyData) => (
                        <PassKeyItem
                            key={passkeyData.id}
                            passkey={passkeyData}
                            onPressMenu={() => {
                                setSelectedPassKey(passkeyData)
                                editPassKeyPopupRef.current?.present()
                            }}
                        />
                    ))
                )}
            </ScrollView>
            <View style={styles.submitContent}>
                <AppButton
                    type="green"
                    disabled={keys.length >= PASSKEY_MAX_COUNT}
                    className="rounded-full"
                    style={styles.submitButton}
                    textStyle={styles.submitButtonText}
                    onPress={() => navigation.navigate('RequirementAddNewPasskey')}
                >
                    {t('passkey_add_button')}
                </AppButton>
            </View>
            <EditPassKeyPopup
                ref={editPassKeyPopupRef}
                onRename={handleRename}
                onRemove={handleRemove}
            />
            <RemovePassKeyConfirmModal
                visible={removeConfirmVisible}
                onClose={() => setRemoveConfirmVisible(false)}
                onConfirm={handleConfirmRemove}
            />
            {(removing || loading) && (
                <View style={styles.loadingOverlay}>
                    <Spinner size="large" color="grey" />
                </View>
            )}
        </View>
    )
}
