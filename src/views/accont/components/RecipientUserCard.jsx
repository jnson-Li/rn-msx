import React from 'react'
import { View, Image, Pressable, StyleSheet } from 'react-native'
import { useSelector } from 'react-redux'
import AppText from '@/components/AppText'
import { CloseIcon } from '@/assets/icon'
import { jsTheme } from '@/theme/jstheme'
import { proportStyles } from '@/styles/proportStyles'
import { ps } from '@/utils/size-matters'
import Avatar from '@/assets/images/assetselector/avatar.png'

/**
 * 内部转账收款人卡片
 * @param {string} [title] 主文案；邮箱查询时传邮箱，否则默认 `UID: {uid}`
 * @param {boolean} [selected] 已确认选中；选中后使用原卡片样式
 * @param {Function} [onPress] 点击整卡（用于确认选中）
 * @param {Function} [onClear] 清除按钮
 */
export default function RecipientUserCard({
    uid,
    nickname,
    avatar,
    title,
    selected = false,
    onPress,
    onClear,
}) {
    const { theme } = useSelector((state) => state.user)
    const palette = jsTheme[theme]
    const primaryText = title || `UID: ${uid}`
    // 候选态：白底/半透明白 + 投影；选中后恢复原 colorBgRh 样式
    const cardBg = selected
        ? palette.colorBgRh
        : theme === 'dark'
          ? '#FFFFFF0F'
          : '#FFFFFF'

    return (
        <Pressable
            className="flex-row items-center"
            style={[
                styles.card,
                selected ? styles.cardSelected : styles.cardCandidate,
                { backgroundColor: cardBg },
            ]}
            onPress={onPress}
            disabled={!onPress}
        >
            <View
                style={[
                    styles.avatarWrap,
                    { backgroundColor: palette.colorBackgroundPrimary100 },
                ]}
            >
                {avatar ? (
                    <Image source={{ uri: avatar }} style={styles.avatar} />
                ) : (
                    <Image source={Avatar} style={styles.avatar} />
                )}
            </View>

            <View style={styles.info}>
                <AppText
                    fontFamily="medium"
                    className="text-[--color-text] font-[500]"
                    style={proportStyles.fs14}
                    useFontForAllLanguages
                    numberOfLines={1}
                >
                    {primaryText}
                </AppText>
                {!!nickname && (
                    <AppText
                        fontFamily="regular"
                        className="text-[--color-text-subtle] font-[400]"
                        style={[proportStyles.fs12, proportStyles.mt4]}
                        useFontForAllLanguages
                        numberOfLines={1}
                    >
                        {nickname}
                    </AppText>
                )}
            </View>

            {!!onClear && (
                <Pressable hitSlop={8} onPress={onClear} style={styles.clearBtn}>
                    <CloseIcon size={ps(16)} />
                </Pressable>
            )}
        </Pressable>
    )
}

const styles = StyleSheet.create({
    card: {
        borderRadius: ps(8),
        paddingHorizontal: ps(14),
        paddingVertical: ps(12),
        minHeight: ps(48),
    },
    cardCandidate: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0x14 / 0xff,
        shadowRadius: 8,
        elevation: 4,
    },
    cardSelected: {
        shadowColor: 'transparent',
        shadowOpacity: 0,
        shadowRadius: 0,
        elevation: 0,
    },
    avatarWrap: {
        width: ps(36),
        height: ps(36),
        borderRadius: ps(18),
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        marginRight: ps(10),
    },
    avatar: {
        width: '100%',
        height: '100%',
    },
    info: {
        flex: 1,
    },
    clearBtn: {
        marginLeft: ps(8),
        justifyContent: 'center',
        alignItems: 'center',
    },
})
