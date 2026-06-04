import React, { useCallback, useRef, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import * as ImagePicker from 'expo-image-picker'
import * as FileSystem from 'expo-file-system/legacy'
import { useNavigation } from '@react-navigation/core'
import { useDispatch, useSelector } from 'react-redux'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import AppText from '@/components/AppText'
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

const MAX_AVATAR_FILE_SIZE = 10 * 1024 * 1024

const styles = StyleSheet.create({
    page: {
        flex: 1,
        backgroundColor: '#000',
    },
    backButton: {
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
    avatar: {
        width: '100%',
        aspectRatio: 1,
        borderRadius: proportionalScale(195),
        alignSelf: 'center',
        overflow: 'hidden',
    },
    avatarImg: {
        width: '100%',
        aspectRatio: 1,
    },
})

const getAssetName = (asset) => {
    if (asset?.fileName) return asset.fileName
    const extension = asset?.mimeType?.split('/')[1] || 'png'
    return `avatar.${extension}`
}

const getAssetContentType = (asset) => asset?.mimeType || 'image/png'

const isOversizedAsset = (asset) =>
    typeof asset?.fileSize === 'number' && asset.fileSize > MAX_AVATAR_FILE_SIZE

const buildUploadHeaders = (headers, contentType) => {
    const nextHeaders = { ...(headers || {}) }
    const hasContentType = Object.keys(nextHeaders).some(
        (key) => key.toLowerCase() === 'content-type',
    )

    if (!hasContentType) {
        nextHeaders['Content-Type'] = contentType
    }

    return nextHeaders
}

export default function EditAvatar() {
    const navigation = useNavigation()
    const dispatch = useDispatch()
    const insets = useSafeAreaInsets()
    const toast = useToast()
    const { userInfo, theme } = useSelector((state) => state.user)
    const actionSheetRef = useRef(null)
    const [confirmOpen, setConfirmOpen] = useState(false)
    const [uploading, setUploading] = useState(false)
    const [avatarReloadKey, setAvatarReloadKey] = useState(0)
    const { t } = useTranslation()
    const avatarUrl = userInfo?.preference?.avatar
    const openActions = useCallback(() => {
        setConfirmOpen(false)
        requestAnimationFrame(() => actionSheetRef.current?.open())
    }, [])

    const uploadSelectedAsset = useCallback(
        async (asset) => {
            if (!asset?.uri || uploading) return

            if (isOversizedAsset(asset)) {
                const message = t('stonks_picture_limite')
                toast.show({
                    message:
                        message && message !== 'stonks_picture_limite'
                            ? message.replace('{num}', '10')
                            : t('avatar_image_too_large'),
                    type: 'error',
                })
                return
            }

            setUploading(true)
            actionSheetRef.current?.close()

            try {
                const contentType = getAssetContentType(asset)
                const presignRes = await uploadAvatar({
                    file_name: getAssetName(asset),
                    content_type: contentType,
                })
                const data = presignRes?.data
                console.log('[EditAvatar] presignRes >', presignRes.extra)
                if (presignRes.extra.code != 0) {
                    console.log('[EditAvatar] entered presign error branch')
                    toast.show({
                        message: presignRes.extra.msg || t('avatar_upload_failed'),
                        type: 'error',
                    })
                    return
                }

                const uploadResponse = await FileSystem.uploadAsync(data.upload_url, asset.uri, {
                    httpMethod: data.method || 'PUT',
                    uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
                    headers: buildUploadHeaders(data.headers, contentType),
                })

                if (uploadResponse.status < 200 || uploadResponse.status >= 300) {
                    throw new Error(`avatar upload failed: ${uploadResponse.status}`)
                }

                const confirmRes = await confirmAvatar({ file_url: data.file_url })
                console.log('[EditAvatar] uploadResponse >', confirmRes)
                dispatch(
                    setUserInfo({
                        ...userInfo,
                        preference: {
                            ...(userInfo?.preference || {}),
                            avatar: data.file_url,
                        },
                    }),
                )
                setAvatarReloadKey(Date.now())
                toast.show({
                    message: t('avatar_updated'),
                    type: 'success',
                })
            } catch (error) {
                console.log('[EditAvatar] upload failed:', error?.message || error)
                toast.show({
                    message: t('avatar_upload_failed'),
                    type: 'error',
                })
            } finally {
                setUploading(false)
            }
        },
        [dispatch, t, toast, uploading, userInfo],
    )

    const pickFromLibrary = useCallback(async () => {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()
        if (!permission.granted) {
            toast.show({ message: t('avatar_album_permission'), type: 'error' })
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
    }, [t, toast, uploadSelectedAsset])

    const takePhoto = useCallback(async () => {
        const permission = await ImagePicker.requestCameraPermissionsAsync()
        if (!permission.granted) {
            toast.show({ message: t('avatar_camera_permission'), type: 'error' })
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
    }, [t, toast, uploadSelectedAsset])

    return (
        <View style={[styles.page, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
            <View>
                <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
                    <BackuconV2 size={proportionalScale(26)} fill={'#FFF'} />
                </Pressable>
            </View>
            <View className="items-center justify-center flex-1">
                <View style={styles.avatar}>
                    {avatarUrl ? (
                        <Image
                            key={`${avatarUrl}-${avatarReloadKey}`}
                            source={{ uri: avatarUrl }}
                            style={styles.avatarImg}
                            contentFit="cover"
                            cachePolicy="none"
                            onError={(error) => {
                                console.log(
                                    '[EditAvatar] avatar image load failed:',
                                    avatarUrl,
                                    error,
                                )
                            }}
                        />
                    ) : theme === 'light' ? (
                        <AvatarLight size="100%" />
                    ) : (
                        <AvatarDark size="100%" />
                    )}
                </View>
            </View>

            <AppButton
                className="mx-4 rounded-full border border-[#FFF]"
                style={styles.authButton}
                textStyle={styles.authButtonText}
                textClassName="font-medium"
                onPress={() => setConfirmOpen(true)}
                type="hollowout"
            >
                {t('avatar_edit_avatar')}
            </AppButton>
            <Modal isOpen={confirmOpen} onClose={() => setConfirmOpen(false)} size="xl">
                <ModalBackdrop />
                <ModalContent>
                    <ModalBody className="px-6">
                        <AppText className="text-[--color-text]" style={styles.modalTitle}>
                            {t('avatar_change_avatar')}
                        </AppText>
                        <AppText className="text-[--color-text]" style={styles.modalText}>
                            {t('avatar_change_description')}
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
                        {t('avatar_take_photo')}
                    </AppText>
                </Pressable>
                <View className="text-[--color-text] border-b border-[--color-border-window]" />

                <Pressable style={styles.sheetItem} onPress={pickFromLibrary}>
                    <AppText className="text-[--color-text]" style={styles.sheetText}>
                        {t('avatar_choose_from_album')}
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
                        {t('colisting_general_btn_cancel')}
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
