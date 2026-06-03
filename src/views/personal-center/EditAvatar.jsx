import React, { useCallback, useRef, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import * as ImagePicker from 'expo-image-picker'
import { useNavigation } from '@react-navigation/core'
import { useDispatch, useSelector } from 'react-redux'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import AppText from '@/components/AppText'
import Button from '@/components/Button'
import BottomCard from '@/components/BottomCard'
import { Modal, ModalBackdrop, ModalContent, ModalBody, ModalFooter } from '@/components/ui/modal'
import { Spinner } from '@/components/ui/spinner'
import { useToast } from '@/hooks/useToast.jsx'
import { confirmAvatar, uploadAvatar } from '@/api/user-profile'
import { setUserInfo } from '@/store/slices/userslices'
import BackuconV2 from '@/assets/icon/BackuconV2'
import AvatarDark from '@/assets/icon/avatar/AvatarDark'
import AvatarLight from '@/assets/icon/avatar/AvatarLight'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import AppButton from '@/components/AppButton'
import { useTranslation } from 'react-i18next'

const styles = StyleSheet.create({
    page: {
        flex: 1,
        backgroundColor: '#000',
        paddingHorizontal: proportionalScale(16),
    },
    avatar: {
        flex: 1,
        width: proportionalScale(390),
        height: proportionalScale(390),
        borderRadius: proportionalScale(195),
        alignSelf: 'center',
        marginTop: proportionalVerticalScale(20),
        overflow: 'hidden',
    },
    backButton: {
        position: 'absolute',
        left: proportionalScale(28),
        top: proportionalVerticalScale(52),
        zIndex: 2,
        padding: proportionalScale(12),
    },
    editButton: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: proportionalVerticalScale(70),
        borderColor: '#fff',
        borderWidth: 1,
        backgroundColor: 'transparent',
    },
    modalTitle: {
        fontSize: proportionalFontScale(18),
        fontWeight: '500',
        textAlign: 'center',
    },
    modalText: {
        marginTop: proportionalVerticalScale(24),
        fontSize: proportionalFontScale(15),
        lineHeight: proportionalFontScale(24),
    },
    modalButton: {
        flex: 1,
        height: proportionalVerticalScale(40),
        borderRadius: proportionalScale(10),
        alignItems: 'center',
        justifyContent: 'center',
    },
    sheetItem: {
        height: proportionalVerticalScale(64),
        alignItems: 'center',
        justifyContent: 'center',
    },
    sheetCancel: {
        marginTop: proportionalVerticalScale(8),

        height: proportionalVerticalScale(76),
    },
    sheetText: {
        fontSize: proportionalFontScale(18),
        lineHeight: proportionalFontScale(26),
    },
    loadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0,0,0,0.3)',
    },
    authButton: {
        height: proportionalVerticalScale(44),
        marginBottom: proportionalVerticalScale(20),
    },
    authButtonText: {
        fontSize: proportionalFontScale(14),
    },
})

const getAvatarSource = (userInfo) => {
    const avatar = userInfo?.preference?.avatar
    return avatar ? { uri: avatar } : avatarDark
}

const getAssetName = (asset) => {
    if (asset?.fileName) return asset.fileName
    const extension = asset?.mimeType?.split('/')[1] || 'png'
    return `avatar.${extension}`
}

const getAssetContentType = (asset) => asset?.mimeType || 'image/png'

export default function EditAvatar() {
    const navigation = useNavigation()
    const dispatch = useDispatch()
    const insets = useSafeAreaInsets()
    const toast = useToast()
    const { userInfo, theme } = useSelector((state) => state.user.userInfo)
    const actionSheetRef = useRef(null)
    const [confirmOpen, setConfirmOpen] = useState(false)
    const [uploading, setUploading] = useState(false)
    const { t, i18n } = useTranslation()
    const openActions = useCallback(() => {
        setConfirmOpen(false)
        requestAnimationFrame(() => actionSheetRef.current?.open())
    }, [])

    const uploadSelectedAsset = useCallback(
        async (asset) => {
            if (!asset?.uri || uploading) return

            setUploading(true)
            actionSheetRef.current?.close()

            try {
                const contentType = getAssetContentType(asset)
                const presignRes = await uploadAvatar({
                    file_name: getAssetName(asset),
                    content_type: contentType,
                })
                const data = presignRes?.data

                const fileResponse = await fetch(asset.uri)
                const blob = await fileResponse.blob()

                const uploadResponse = await fetch(data.upload_url, {
                    method: data.method || 'PUT',
                    headers: data.headers || { 'Content-Type': contentType },
                    body: blob,
                })

                if (!uploadResponse.ok) {
                    throw new Error(`avatar upload failed: ${uploadResponse.status}`)
                }

                await confirmAvatar({ file_url: data.file_url })

                dispatch(
                    setUserInfo({
                        ...userInfo,
                        preference: {
                            ...(userInfo?.preference || {}),
                            avatar: data.file_url,
                        },
                    }),
                )
                toast.show({
                    message: '头像已更新',
                    type: 'success',
                })
            } catch (error) {
                console.log('[EditAvatar] upload failed:', error?.message || error)
                toast.show({
                    message: '头像上传失败',
                    type: 'error',
                })
            } finally {
                setUploading(false)
            }
        },
        [dispatch, toast, uploading, userInfo],
    )

    const pickFromLibrary = useCallback(async () => {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()
        if (!permission.granted) {
            toast.show({ message: '请开启相册权限', type: 'error' })
            return
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.9,
        })

        if (!result.canceled) {
            uploadSelectedAsset(result.assets?.[0])
        }
    }, [toast, uploadSelectedAsset])

    const takePhoto = useCallback(async () => {
        const permission = await ImagePicker.requestCameraPermissionsAsync()
        if (!permission.granted) {
            toast.show({ message: '请开启相机权限', type: 'error' })
            return
        }

        const result = await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.9,
        })

        if (!result.canceled) {
            uploadSelectedAsset(result.assets?.[0])
        }
    }, [toast, uploadSelectedAsset])

    return (
        <View style={[styles.page, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
            <View style={styles.avatar}>
                {theme === 'light' ? <AvatarLight size="100%" /> : <AvatarDark size="100%" />}
            </View>

            <AppButton
                className=" rounded-full border border-[--color-text] "
                style={styles.authButton}
                textStyle={styles.authButtonText}
                textClassName="font-medium"
                onPress={() => setConfirmOpen(true)}
                type="hollowout"
            >
                编辑头像
            </AppButton>
            <Modal isOpen={confirmOpen} onClose={() => setConfirmOpen(false)} size="xl">
                <ModalBackdrop />
                <ModalContent>
                    <ModalBody className="px-6">
                        <AppText className="text-[--color-text]" style={styles.modalTitle}>
                            修改头像
                        </AppText>
                        <AppText className="text-[--color-text]" style={styles.modalText}>
                            您的头像将用于资料页面、跟单交易页面、交易机器人页面以及观点页面，每7天可以更换一次。
                        </AppText>
                    </ModalBody>
                    <ModalFooter className="flex-row items-center justify-between gap-5 px-6 pb-6">
                        <AppButton
                            className="flex-1 rounded-full"
                            style={styles.modalButton}
                            textStyle={styles.sheetText}
                            textClassName="font-medium"
                            onPress={() => setConfirmOpen(false)}
                            type="gray"
                        >
                            {t('colisting_general_btn_cancel')}
                        </AppButton>
                        <AppButton
                            className="flex-1 rounded-full"
                            style={styles.modalButton}
                            textStyle={styles.sheetText}
                            textClassName="font-medium"
                            onPress={openActions}
                            type="contrast"
                        >
                            {t('ok_component_okline_common_confirm')}
                        </AppButton>
                    </ModalFooter>
                </ModalContent>
            </Modal>

            <BottomCard ref={actionSheetRef}>
                <Pressable style={styles.sheetItem} onPress={takePhoto}>
                    <AppText className="text-[--color-text] " style={styles.sheetText}>
                        拍照
                    </AppText>
                </Pressable>
                <View className="text-[--color-text] border-b border-[--color-border-window]" />

                <Pressable style={styles.sheetItem} onPress={pickFromLibrary}>
                    <AppText className="text-[--color-text]" style={styles.sheetText}>
                        从相册中选择
                    </AppText>
                </Pressable>
                <View className="text-[--color-text] h-1 bg-[--color-border-window]" />

                <Pressable
                    style={[styles.sheetItem, styles.sheetCancel]}
                    onPress={() => actionSheetRef.current?.close()}
                >
                    <AppText
                        className="text-[--color-text]"
                        style={styles.sheetText}
                        fontFamily="semibold"
                    >
                        取消
                    </AppText>
                </Pressable>
            </BottomCard>

            {uploading && (
                <View style={styles.loadingOverlay}>
                    <Spinner size="large" color="grey" />
                </View>
            )}
        </View>
    )
}
