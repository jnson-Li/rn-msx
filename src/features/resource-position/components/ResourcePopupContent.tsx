import { useMemo, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'

import CloseXIcon from '@/assets/icon/CloseXIcon'
import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import { ModalContent } from '@/components/ui/modal'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

import { POPUP_CONTENT_MODE } from '../constants'
import type { PopupResource } from '../types'
import { resolveLocalizedText } from '../utils/localizedText'
import { resolveResourceIcon } from '../utils/resourceMatching'

/**
 * 资源位弹窗内容。由 ModalStackProvider 负责居中与遮罩，这里只画卡片本身。
 * 结构参照 AppVersionUpdateModal，主题色沿用同一套 CSS 变量类名。
 */

const styles = StyleSheet.create({
    content: {
        width: proportionalScale(300),
        maxWidth: '92%',
        borderRadius: proportionalScale(20),
        paddingTop: 0,
        paddingHorizontal: 0,
        paddingBottom: 0,
        overflow: 'hidden',
    },
    imageOnlyRoot: {
        width: proportionalScale(300),
        maxWidth: '92%',
        alignItems: 'center',
    },
    imageOnlyImage: {
        width: '100%',
        borderRadius: proportionalScale(16),
    },
    coverImage: {
        width: '100%',
    },
    body: {
        paddingHorizontal: proportionalScale(20),
        paddingTop: proportionalVerticalScale(20),
        paddingBottom: proportionalVerticalScale(20),
    },
    title: {
        fontSize: proportionalFontScale(18),
        lineHeight: proportionalFontScale(24),
        textAlign: 'center',
    },
    text: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(20),
        marginTop: proportionalVerticalScale(10),
        textAlign: 'center',
    },
    button: {
        width: '100%',
        height: proportionalVerticalScale(44),
        borderRadius: proportionalScale(999),
        marginTop: proportionalVerticalScale(20),
    },
    buttonText: {
        fontSize: proportionalFontScale(16),
    },
    detachedCloseButton: {
        marginTop: proportionalVerticalScale(20),
        width: proportionalScale(32),
        height: proportionalScale(32),
        borderRadius: proportionalScale(999),
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.16)',
    },
    cornerCloseButton: {
        position: 'absolute',
        top: proportionalScale(10),
        right: proportionalScale(10),
        width: proportionalScale(28),
        height: proportionalScale(28),
        borderRadius: proportionalScale(999),
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.28)',
        zIndex: 2,
    },
})

/** 默认封面比例，真实比例在 onLoad 里回填，避免运营图被拉伸 */
const DEFAULT_IMAGE_RATIO = 4 / 3

interface ResourcePopupContentProps {
    popup: PopupResource
    onPress: () => void
    onClose: () => void
}

const ResourcePopupContent = ({ popup, onPress, onClose }: ResourcePopupContentProps) => {
    const { t, i18n } = useTranslation()
    const theme = useSelector((state: { user: { theme: string } }) => state.user.theme)
    const [imageRatio, setImageRatio] = useState(DEFAULT_IMAGE_RATIO)

    const imageUri = resolveResourceIcon(popup, theme === 'dark')

    // i18n.language 必须进依赖：切语言后接口文案要跟着换
    const title = useMemo(
        () => resolveLocalizedText(popup.title, i18n.language),
        [popup.title, i18n.language],
    )
    const content = useMemo(
        () => resolveLocalizedText(popup.content, i18n.language),
        [popup.content, i18n.language],
    )
    const buttonText = useMemo(
        () => resolveLocalizedText(popup.buttonText, i18n.language),
        [popup.buttonText, i18n.language],
    )

    const handleImageLoad = (event: { source?: { width?: number; height?: number } | null }) => {
        const width = event?.source?.width
        const height = event?.source?.height
        if (!width || !height) return

        setImageRatio(width / height)
    }

    // 纯图片弹窗：整张图可点，关闭按钮放图片下方，符合运营素材的常见排版
    if (popup.contentMode === POPUP_CONTENT_MODE.IMAGE || (!title && !content)) {
        if (!imageUri) return null

        return (
            <View style={styles.imageOnlyRoot}>
                <Pressable
                    onPress={onPress}
                    accessibilityRole="button"
                    accessibilityLabel={popup.name}
                >
                    <Image
                        source={{ uri: imageUri }}
                        style={[styles.imageOnlyImage, { aspectRatio: imageRatio }]}
                        contentFit="contain"
                        onLoad={handleImageLoad}
                    />
                </Pressable>
                <Pressable onPress={onClose} hitSlop={10} style={styles.detachedCloseButton}>
                    <CloseXIcon size={proportionalScale(18)} fill="#FFFFFF" />
                </Pressable>
            </View>
        )
    }

    return (
        <ModalContent className="bg-[--modal-bg-color]" style={styles.content}>
            <Pressable onPress={onClose} hitSlop={10} style={styles.cornerCloseButton}>
                <CloseXIcon size={proportionalScale(16)} fill="#FFFFFF" />
            </Pressable>
            {!!imageUri && (
                <Image
                    source={{ uri: imageUri }}
                    style={[styles.coverImage, { aspectRatio: imageRatio }]}
                    contentFit="cover"
                    onLoad={handleImageLoad}
                />
            )}
            <View style={styles.body}>
                {!!title && (
                    <AppText className="text-[--color-text]" style={styles.title} fontFamily="bold">
                        {title}
                    </AppText>
                )}
                {!!content && (
                    <AppText className="text-[--color-text-weak]" style={styles.text}>
                        {content}
                    </AppText>
                )}
                <AppButton
                    type="green"
                    className="rounded-full"
                    style={styles.button}
                    textStyle={styles.buttonText}
                    onPress={onPress}
                >
                    {buttonText || t('commonall_text_btn_view_more')}
                </AppButton>
            </View>
        </ModalContent>
    )
}

export default ResourcePopupContent
