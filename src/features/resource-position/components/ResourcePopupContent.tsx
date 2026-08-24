import { useMemo, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'

import CloseCircleIcon from '@/assets/icon/CloseCircleIcon'
import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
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
 * 资源位弹窗内容。居中与遮罩由 ModalStackProvider 负责，这里只画卡片和它下方的关闭按钮。
 *
 * 尺寸与配色取自设计稿「弹窗-图+文字+按钮」（浅色 103390-178275 / 深色 103390-178422）：
 * 卡片 320 宽、圆角 20、内边距 20，图片是居中的 140×140 缩略图（不是通栏大图），
 * 关闭按钮脱离卡片、居中放在下方 20px 处。
 *
 * 卡片底色与正文色没有走 --modal-bg-color / --color-text-weak：
 * 设计稿给的是 #141415 与 #383838，和这两个 token（#1D1D1D、#626262）对不上，
 * 这里以设计稿为准，故直接按主题取色。
 */

const POPUP_PALETTE = {
    light: {
        card: '#FFFFFF',
        title: '#000000',
        content: '#383838',
        contentOpacity: 1,
        close: '#AFAFAF',
        closeOpacity: 1,
    },
    dark: {
        card: '#141415',
        title: '#FFFFFF',
        content: '#FFFFFF',
        contentOpacity: 0.9,
        close: '#FFFFFF',
        closeOpacity: 0.4,
    },
} as const

const CARD_WIDTH = proportionalScale(320)
const CLOSE_ICON_SIZE = proportionalScale(24)

const styles = StyleSheet.create({
    root: {
        alignItems: 'center',
    },
    card: {
        width: CARD_WIDTH,
        maxWidth: '92%',
        borderRadius: proportionalScale(20),
        padding: proportionalScale(20),
        alignItems: 'center',
        overflow: 'hidden',
    },
    thumbnail: {
        width: proportionalScale(140),
        height: proportionalScale(140),
    },
    title: {
        width: '100%',
        fontSize: proportionalFontScale(18),
        lineHeight: proportionalFontScale(25.2),
        textAlign: 'center',
    },
    text: {
        width: '100%',
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(19.6),
        textAlign: 'center',
    },
    button: {
        width: '100%',
        height: proportionalVerticalScale(44),
        borderRadius: proportionalScale(100),
    },
    buttonText: {
        fontSize: proportionalFontScale(16),
    },
    closeButton: {
        marginTop: proportionalVerticalScale(20),
    },
    // 全图模式：整张图即卡片，圆角与图文模式保持一致
    imageOnlyImage: {
        width: CARD_WIDTH,
        maxWidth: '92%',
        borderRadius: proportionalScale(20),
    },
})

/** 设计稿的纵向间距：图↓文 16、标题↓正文 12、文字块↓按钮 24 */
const GAP_AFTER_IMAGE = proportionalVerticalScale(16)
const GAP_BETWEEN_TEXT = proportionalVerticalScale(12)
const GAP_BEFORE_BUTTON = proportionalVerticalScale(24)

/** 全图模式的默认封面比例，真实比例在 onLoad 里回填，避免运营图被拉伸 */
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

    const isDark = theme === 'dark'
    const palette = isDark ? POPUP_PALETTE.dark : POPUP_PALETTE.light

    // 弹窗图标同样按语言配置，和文案一起随 i18n.language 变化
    const imageUri = useMemo(
        () => resolveResourceIcon(popup, isDark, i18n.language),
        [popup, isDark, i18n.language],
    )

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

    const closeButton = (
        <Pressable
            onPress={onClose}
            hitSlop={12}
            style={styles.closeButton}
            accessibilityRole="button"
        >
            <CloseCircleIcon
                size={CLOSE_ICON_SIZE}
                fill={palette.close}
                fillOpacity={palette.closeOpacity}
            />
        </Pressable>
    )

    // 全图模式：整张图可点，不画卡片底色与文案
    if (popup.contentMode === POPUP_CONTENT_MODE.IMAGE) {
        if (!imageUri) return null

        return (
            <View style={styles.root}>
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
                {closeButton}
            </View>
        )
    }

    // 运营可能只配了其中几块，缺哪块就把它的上间距一起省掉，避免出现空白带
    const titleSpacing = imageUri ? GAP_AFTER_IMAGE : 0
    const contentSpacing = title ? GAP_BETWEEN_TEXT : titleSpacing
    const hasContentAbove = !!imageUri || !!title || !!content

    return (
        <View style={styles.root}>
            <View style={[styles.card, { backgroundColor: palette.card }]}>
                {!!imageUri && (
                    <Image
                        source={{ uri: imageUri }}
                        style={styles.thumbnail}
                        contentFit="contain"
                    />
                )}
                {!!title && (
                    <AppText
                        style={[styles.title, { color: palette.title, marginTop: titleSpacing }]}
                        fontFamily="bold"
                    >
                        {title}
                    </AppText>
                )}
                {!!content && (
                    <AppText
                        style={[
                            styles.text,
                            {
                                color: palette.content,
                                opacity: palette.contentOpacity,
                                marginTop: contentSpacing,
                            },
                        ]}
                    >
                        {content}
                    </AppText>
                )}
                <AppButton
                    type="green"
                    // AppButton 没有 rounded-* 时会自己套一个 rounded-xl，必须显式给圆角
                    className="rounded-full"
                    style={[styles.button, hasContentAbove && { marginTop: GAP_BEFORE_BUTTON }]}
                    textStyle={styles.buttonText}
                    onPress={onPress}
                >
                    {buttonText || t('commonall_text_btn_view_more')}
                </AppButton>
            </View>
            {closeButton}
        </View>
    )
}

export default ResourcePopupContent
