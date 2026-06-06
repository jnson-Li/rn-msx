import React from 'react'
import { StyleSheet, Pressable, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useNavigation } from '@react-navigation/native'

import AppText from '@/components/AppText'
import { proportStyles } from '@/styles/proportStyles'
import { proportionalFontScale, proportionalScale } from '@/utils/size-matters'
import TradePerpetualBadge from '@/features/trade/shared/components/TradePerpetualBadge'
import { buildContractDetailsRouteParams } from '@/features/trade/shared/utils/contractDetailsRoute'

const scaleUp = (size) => proportionalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

export function ContractInfoTag({ text, className, textClassName = 'text-[#fff]' }) {
    return (
        <View style={styles.tag} className={className}>
            <AppText className={textClassName} style={styles.tagText} fontFamily="medium">
                {text}
            </AppText>
        </View>
    )
}

function useNavigationSafe() {
    try {
        return useNavigation()
    } catch {
        return null
    }
}

export function ContractInfoHeader({
    position = {},
    style,
    label,
    directionTagClassName,
    rightContent,
}) {
    const { t, i18n } = useTranslation()
    const navigation = useNavigationSafe()
    const isLong = position.longFlag === 1
    const defaultDirectionClass = isLong ? 'bg-[--color-text-up]' : 'bg-[--color-text-down]'
    const space = i18n.language === 'en' ? ' ' : ''
    return (
        <View style={[styles.cardHeader, style]}>
            <View style={styles.headerLeftSlot}>
                <Pressable
                    style={styles.headerLeft}
                    onPress={() =>
                        navigation?.navigate(
                            'ContractDetails',
                            buildContractDetailsRouteParams(position),
                        )
                    }
                >
                    <ContractInfoTag
                        text={
                            label ??
                            (isLong
                                ? t('contract_position_open_long')
                                : t('contract_position_open_short'))
                        }
                        className={directionTagClassName ?? defaultDirectionClass}
                    />
                    <AppText
                        className="text-[--color-text]"
                        style={proportStyles.fs16}
                        fontFamily="medium"
                    >
                        {position.coType === 1 ? `${position.symbol || ''}USDT` : position.symbol}
                    </AppText>
                    <TradePerpetualBadge />
                    <ContractInfoTag
                        text={`${position.marginMode === 1 ? t('trade_charts_subtitle_riskreward_crossposition') : t('trade_charts_subtitle_riskreward_isoposition')}${space}${position.leverage || 1}X`}
                        className={
                            isLong ? 'bg-[--color-bg-green-t12]' : 'bg-[--color-bg-orange-t12]'
                        }
                        textClassName={
                            isLong ? 'text-[--color-text-up]' : 'text-[--color-text-down]'
                        }
                    />
                </Pressable>
            </View>
            {rightContent ? <View style={styles.headerRight}>{rightContent}</View> : null}
        </View>
    )
}

const styles = StyleSheet.create({
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: scaleUp(22),
    },
    headerLeftSlot: {
        flex: 1,
        minWidth: 0,
    },
    headerLeft: {
        alignSelf: 'flex-start',
        maxWidth: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        gap: scaleUp(8),
        flexWrap: 'wrap',
    },
    headerRight: {
        flexShrink: 0,
        marginLeft: scaleUp(8),
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
    },
    tag: {
        borderRadius: scaleUp(4),
        paddingHorizontal: scaleUp(4),
        paddingVertical: scaleUp(2),
    },
    tagText: {
        fontSize: scaleUpFont(12),
    },
})
