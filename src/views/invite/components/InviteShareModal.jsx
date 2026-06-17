import React, { useRef, forwardRef, useImperativeHandle, useState, useCallback } from 'react'
import { InteractionManager, Platform, Pressable, View } from 'react-native'
import ViewShot, { captureRef } from 'react-native-view-shot'
import { useTranslation } from 'react-i18next'
import { HStack } from '@/components/ui'
import Icon from '@/components/Icon'
import { Image } from 'expo-image'
import logo from '@/assets/images/share/logo.png'
import bgInvite from '@/assets/images/share/bgInvite.png'
import QRCode from 'react-native-qrcode-svg'
import * as MediaLibrary from 'expo-media-library'
import * as Linking from 'expo-linking'
import { useToast } from '@/hooks/useToast.jsx'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import { scale, verticalScale } from '@/utils/size-matters'
import { useSelector } from 'react-redux'
import { Actionsheet, ActionsheetBackdrop, ActionsheetContent } from '@/components/ui/actionsheet'
import {
    Modal,
    ModalBackdrop,
    ModalContent,
    ModalHeader,
    ModalBody,
    ModalFooter,
} from '@/components/ui/modal'
import { Button, ButtonText } from '@/components/ui/button'
import { Heading } from '@/components/ui/heading'
import ShareSaveIcon from '@/assets/icon/trade/ShareSaveIcon'
import AppText from '@/components/AppText'
import XIcon from '@/assets/icon/share/XIcon'
import TgIcon from '@/assets/icon/share/TgIcon'

const s = (n) => scale(n)
const vs = (n) => verticalScale(n)

// Figma 分享卡片 342×401.44（bgInvite @2x: 684×803）
const FIGMA = {
    cardHeight: vs(401),
    cardRadius: s(10),
    cardPadding: s(20),
    sectionGap: vs(30),
    slotPaddingX: s(24),
    slotGap: vs(22),
    headerToSlotGap: vs(16),
    dragAreaHeight: vs(35),
    titleAreaHeight: vs(24),
    dragWidth: s(30),
    dragHeight: s(3),
    modalTitleSize: s(16),
    logoWidth: s(75),
    logoHeight: vs(26),
    titleColWidth: s(138),
    titlePaddingTop: vs(26),
    titleFontSize: s(23),
    titleLineHeight: vs(33),
    illustrationWidth: s(150),
    illustrationHeight: vs(113),
    codeLabelSize: s(12),
    codeValueSize: s(24),
    qrSectionGap: vs(21),
    qrTextGap: s(4),
    qrLabelSize: s(12),
    qrDescSize: s(14),
    qrBoxSize: s(56),
    qrCodeSize: s(49),
    qrBoxRadius: s(4),
    qrBoxPaddingLeft: s(3),
    qrBoxPaddingRight: s(4),
    qrBoxPaddingVertical: s(4),
    shareBtnGap: s(4),
}

// bgInvite 为深色底图，卡片内文字颜色固定按设计稿
const CARD_COLOR = {
    text: '#FFFFFF',
    subtle: 'rgba(255,255,255,0.5)',
    green: '#BCFF2F',
    divider: 'rgba(255,255,255,0.12)',
}

const InviteShareModal = ({}, ref) => {
    const [inviteCode, setInviteCode] = useState('')
    const [url, setUrl] = useState('')
    const [isOpen, setIsOpen] = useState(false)
    const toast = useToast()
    const imageRef = useRef(null)
    const { t, i18n } = useTranslation()
    const [showPermissionModal, setShowPermissionModal] = useState(false)
    const { theme } = useSelector((state) => state.user)
    const isLight = theme === 'light'
    const dragIndicatorColor = isLight ? '#D9D9D9' : 'rgba(255,255,255,0.3)'

    const closeShareSheet = useCallback(() => {
        setIsOpen(false)
        setShowPermissionModal(false)
    }, [])

    const openPermissionSettingsModal = useCallback(() => {
        setIsOpen(false)
        setShowPermissionModal(true)
    }, [])

    const getInviteUrl = async () => {
        if (Platform.OS === 'android') {
            setUrl('https://play.google.com/store/apps/details?id=com.msx.exapp')
        } else if (Platform.OS === 'ios') {
            setUrl('https://apps.apple.com/us/app/msx-buy-bitcoin-crypto/id6759999989')
        } else {
            setUrl(process.env.EXPO_PUBLIC_VITE_API_PATH || '')
        }
    }

    const onSaveImageAsync = async () => {
        try {
            const targetRef = imageRef.current
            if (!targetRef?.capture) {
                toast.show({ message: t('commonall_error_toast') })
                return
            }

            await new Promise((resolve) => InteractionManager.runAfterInteractions(() => resolve()))
            await new Promise((resolve) => requestAnimationFrame(() => resolve()))
            await new Promise((resolve) => setTimeout(resolve, 80))

            const localUri = await Promise.race([
                captureRef(targetRef, {
                    format: 'png',
                    quality: 0.95,
                    result: 'tmpfile',
                }),
                new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('capture_timeout')), 5000),
                ),
            ])
            if (!localUri) {
                toast.show({ message: t('commonall_error_toast') })
                return
            }

            const assetUri = localUri.startsWith('file://') ? localUri : `file://${localUri}`
            await MediaLibrary.saveToLibraryAsync(assetUri)

            toast.show({
                message: t('picture_saved__album'),
                type: 'success',
                duration: 2000,
                position: 'center',
                offset: -80,
            })
        } catch (e) {
            console.error('保存分享错误', e)
            toast.show({ message: t('commonall_error_toast') })
        }
    }

    const ensureSavePhotoPermission = async () => {
        try {
            const currentPermission = await MediaLibrary.getPermissionsAsync(true)
            if (currentPermission.granted) return true

            if (currentPermission.canAskAgain === false) {
                openPermissionSettingsModal()
                return false
            }

            const requestedPermission = await MediaLibrary.requestPermissionsAsync(true)
            if (requestedPermission.granted) return true

            if (requestedPermission.canAskAgain === false) {
                openPermissionSettingsModal()
                return false
            }

            toast.show({ message: t('commonall_no_permission_toast') })
            return false
        } catch (error) {
            console.error('保存相册权限请求失败:', error)
            toast.show({ message: t('commonall_error_toast') })
            return false
        }
    }

    const checkHandle = async () => {
        const hasPermission = await ensureSavePhotoPermission()
        if (!hasPermission) return
        await onSaveImageAsync()
    }

    const handleNavigate = async (to) => {
        const shareText =
            i18n?.language === 'zh' || i18n?.language === 'zh_TW'
                ? '来，分你一半，一起躺赚返佣 🚀'
                : 'Come share the rewards with me 🚀'
        try {
            switch (to) {
                case 'X':
                    await Linking.openURL(
                        `https://x.com/intent/post?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(url)}`,
                    )
                    break
                case 'Telegram':
                    await Linking.openURL(
                        `https://t.me/share/url?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(url)}`,
                    )
                    break
                default:
                    break
            }
        } catch (error) {
            console.error('跳转失败:', error)
        }
    }

    const handleCopyLink = () => {
        if (!url) return
        const shareText =
            i18n?.language === 'zh' || i18n?.language === 'zh_TW'
                ? `来，分你一半，一起躺赚返佣 🚀\n邀请码: ${inviteCode}\n${url}`
                : `Come share the rewards with me 🚀\nInvite Code: ${inviteCode}\n${url}`
        useCopyToClipboard(shareText).then(() => {
            toast.show({ message: t('commonall_toast_text_copied'), type: 'success' })
        })
    }

    useImperativeHandle(ref, () => ({
        open: (data) => {
            setInviteCode(data?.inviteCode || '')
            getInviteUrl()
            setIsOpen(true)
        },
        close: () => closeShareSheet(),
    }))

    return (
        <>
            <Actionsheet isOpen={isOpen} onClose={closeShareSheet}>
                <ActionsheetBackdrop className="bg-black/60" />
                <ActionsheetContent className="rounded-t-[16px] border-0 bg-[--color-background-window] px-0">
                    {/* Drag Indicator */}
                    <View
                        className="items-center justify-center"
                        style={{ height: FIGMA.dragAreaHeight }}
                    >
                        <View
                            style={{
                                width: FIGMA.dragWidth,
                                height: FIGMA.dragHeight,
                                borderRadius: 100,
                                backgroundColor: dragIndicatorColor,
                            }}
                        />
                    </View>

                    {/* Title */}
                    <View className="items-center justify-center" style={{ height: FIGMA.titleAreaHeight }}>
                        <AppText
                            style={{ fontSize: FIGMA.modalTitleSize }}
                            className="text-center text-[--color-text]"
                            fontFamily="medium"
                        >
                            邀请好友
                        </AppText>
                    </View>

                    {/* Slot: card + share buttons */}
                    <View
                        style={{
                            marginTop: FIGMA.headerToSlotGap,
                            gap: FIGMA.slotGap,
                            paddingHorizontal: FIGMA.slotPaddingX,
                        }}
                    >
                        {/* Share Card */}
                        <View
                            style={{ borderRadius: FIGMA.cardRadius, overflow: 'hidden' }}
                        >
                            <ViewShot
                                ref={imageRef}
                                style={{
                                    width: '100%',
                                    height: FIGMA.cardHeight,
                                }}
                                options={{ format: 'png', quality: 0.95 }}
                                collapsable={false}
                            >
                                <View
                                    collapsable={false}
                                    style={{
                                        width: '100%',
                                        height: FIGMA.cardHeight,
                                        overflow: 'hidden',
                                        position: 'relative',
                                    }}
                                >
                                    <Image
                                        source={bgInvite}
                                        style={{
                                            position: 'absolute',
                                            top: 0,
                                            left: 0,
                                            width: '100%',
                                            height: FIGMA.cardHeight,
                                        }}
                                        contentFit="fill"
                                    />

                                    <View
                                        collapsable={false}
                                        style={{
                                            padding: FIGMA.cardPadding,
                                            gap: FIGMA.sectionGap,
                                        }}
                                    >
                                        {/* Logo */}
                                        <Image
                                            source={logo}
                                            style={{
                                                width: FIGMA.logoWidth,
                                                height: FIGMA.logoHeight,
                                            }}
                                            contentFit="contain"
                                        />

                                        {/* Title + illustration area */}
                                        <View
                                            className="flex-row justify-between items-center"
                                            style={{ minHeight: FIGMA.illustrationHeight }}
                                        >
                                            <View
                                                style={{
                                                    width: FIGMA.titleColWidth,
                                                    paddingTop: FIGMA.titlePaddingTop,
                                                }}
                                            >
                                                <AppText
                                                    fontFamily="semibold"
                                                    style={{
                                                        fontSize: FIGMA.titleFontSize,
                                                        lineHeight: FIGMA.titleLineHeight,
                                                        color: CARD_COLOR.text,
                                                    }}
                                                >
                                                    {'来，分你一半\n一起躺赚返佣'}
                                                </AppText>
                                            </View>
                                            <View
                                                style={{
                                                    width: FIGMA.illustrationWidth,
                                                    height: FIGMA.illustrationHeight,
                                                }}
                                            />
                                        </View>

                                        {/* Invite code */}
                                        <View>
                                            <AppText
                                                fontFamily="regular"
                                                style={{
                                                    fontSize: FIGMA.codeLabelSize,
                                                    color: CARD_COLOR.subtle,
                                                }}
                                            >
                                                我的邀请码
                                            </AppText>
                                            <AppText
                                                fontFamily="bold"
                                                style={{
                                                    fontSize: FIGMA.codeValueSize,
                                                    color: CARD_COLOR.green,
                                                    marginTop: s(2),
                                                }}
                                            >
                                                {inviteCode}
                                            </AppText>
                                        </View>

                                        {/* QR section */}
                                        <View style={{ gap: FIGMA.qrSectionGap }}>
                                            <View
                                                style={{
                                                    height: 0.5,
                                                    backgroundColor: CARD_COLOR.divider,
                                                }}
                                            />
                                            <View className="flex-row justify-between items-center">
                                                <View style={{ gap: FIGMA.qrTextGap }}>
                                                    <AppText
                                                        fontFamily="regular"
                                                        style={{
                                                            fontSize: FIGMA.qrLabelSize,
                                                            color: CARD_COLOR.subtle,
                                                        }}
                                                    >
                                                        扫码加入MSX
                                                    </AppText>
                                                    <AppText
                                                        fontFamily="medium"
                                                        style={{
                                                            fontSize: FIGMA.qrDescSize,
                                                            color: CARD_COLOR.text,
                                                        }}
                                                    >
                                                        让优质资产自由流通
                                                    </AppText>
                                                </View>

                                                {!!(
                                                    url || process.env.EXPO_PUBLIC_VITE_API_PATH
                                                ) && (
                                                    <View
                                                        style={{
                                                            width: FIGMA.qrBoxSize,
                                                            height: FIGMA.qrBoxSize,
                                                            borderRadius: FIGMA.qrBoxRadius,
                                                            backgroundColor: '#FFFFFF',
                                                            paddingLeft: FIGMA.qrBoxPaddingLeft,
                                                            paddingRight: FIGMA.qrBoxPaddingRight,
                                                            paddingVertical:
                                                                FIGMA.qrBoxPaddingVertical,
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                        }}
                                                    >
                                                        <QRCode
                                                            value={
                                                                url ||
                                                                process.env
                                                                    .EXPO_PUBLIC_VITE_API_PATH
                                                            }
                                                            size={FIGMA.qrCodeSize}
                                                            level="M"
                                                        />
                                                    </View>
                                                )}
                                            </View>
                                        </View>
                                    </View>
                                </View>
                            </ViewShot>
                        </View>

                        {/* Share Buttons - 与 ShareModal 保持一致 */}
                        <HStack className="items-start justify-between px-[10px] gap-[16px]">
                            <View className="flex flex-col items-center" style={{ gap: FIGMA.shareBtnGap }}>
                                <Pressable
                                    className={`flex items-center justify-center w-[44px] h-[44px] rounded-full ${isLight ? 'bg-[#55B813]' : 'bg-[--color-background-primary100]'}`}
                                    onPress={() => checkHandle()}
                                >
                                    <ShareSaveIcon className="text-white" size={s(24)} />
                                </Pressable>
                                <AppText
                                    className="text-[--color-text] text-[14px] text-nowrap"
                                    fontFamily="regular"
                                >
                                    {t('swaptrade_share_text_save_image')}
                                </AppText>
                            </View>

                            <View className="flex flex-col items-center" style={{ gap: FIGMA.shareBtnGap }}>
                                <Pressable
                                    className={`flex items-center justify-center w-[44px] h-[44px] rounded-full ${isLight ? 'bg-[--color-text]' : 'bg-[--color-background-primary100]'}`}
                                    onPress={() => handleNavigate('X')}
                                >
                                    <XIcon size={s(20)} />
                                </Pressable>
                                <AppText
                                    className="text-[--color-text] text-[14px] text-nowrap"
                                    fontFamily="regular"
                                    useFontForAllLanguages
                                >
                                    X
                                </AppText>
                            </View>

                            <View className="flex flex-col items-center" style={{ gap: FIGMA.shareBtnGap }}>
                                <Pressable
                                    className={`flex items-center justify-center w-[44px] h-[44px] rounded-full ${isLight ? 'bg-[#51aae4]' : 'bg-[--color-background-primary100]'}`}
                                    onPress={() => handleNavigate('Telegram')}
                                >
                                    <TgIcon size={s(22)} />
                                </Pressable>
                                <AppText
                                    className="text-[--color-text] text-[14px] text-nowrap"
                                    fontFamily="regular"
                                    useFontForAllLanguages
                                >
                                    Telegram
                                </AppText>
                            </View>

                            <View className="flex flex-col items-center" style={{ gap: FIGMA.shareBtnGap }}>
                                <Pressable
                                    className={`flex items-center justify-center w-[44px] h-[44px] rounded-full ${isLight ? 'bg-[--color-text]' : 'bg-[--color-background-primary100]'}`}
                                    onPress={handleCopyLink}
                                >
                                    <Icon className="text-white" size={s(24)} icon="&#xe64d;" />
                                </Pressable>
                                <AppText
                                    className="text-[--color-text] text-[14px] text-nowrap"
                                    fontFamily="regular"
                                >
                                    {t('colisting_share_btn_copy_link')}
                                </AppText>
                            </View>
                        </HStack>
                    </View>

                    {/* Bottom safe area */}
                    <View style={{ height: Platform.OS === 'ios' ? 34 : 12, marginTop: 12 }} />
                </ActionsheetContent>
            </Actionsheet>

            <Modal
                isOpen={showPermissionModal}
                onClose={() => setShowPermissionModal(false)}
                size="md"
            >
                <ModalBackdrop className="bg-[#222]" />
                <ModalContent className="bg-[--bg-color] p-6 border-0" style={{ zIndex: 1 }}>
                    <ModalHeader>
                        <Heading size="md" className="text-[--color-text]">
                            {t('no_permission')}
                        </Heading>
                    </ModalHeader>
                    <ModalBody>
                        <AppText className="text-[--color-text]" fontFamily="regular">
                            {t('common_permission_photograph')}
                        </AppText>
                    </ModalBody>
                    <ModalFooter>
                        <Button action="secondary" onPress={() => setShowPermissionModal(false)}>
                            <ButtonText className="text-[--color-text]">
                                {t('colisting_general_btn_cancel')}
                            </ButtonText>
                        </Button>
                        <Button
                            onPress={() => {
                                setShowPermissionModal(false)
                                Linking.openSettings()
                            }}
                        >
                            <ButtonText className="text-[--color-text]">
                                {t('trade_banner_btn_go_to_settings')}
                            </ButtonText>
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>
        </>
    )
}

export default forwardRef(InviteShareModal)
