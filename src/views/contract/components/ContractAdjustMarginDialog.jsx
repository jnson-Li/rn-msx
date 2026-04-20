import React, { useState, forwardRef, useCallback, useRef, useImperativeHandle } from 'react'
import BottomCard from '@/components/BottomCard'
import Icon from '@/components/Icon'
import { View, Pressable } from 'react-native'
import DropdownSelector from '@/components/DropdownSelector'
import { Input, InputField } from '@/components/ui'
import Button from '@/components/Button'
import { pubSub } from '@/views/contract/utils/pubsub'
import { useToast } from '@/hooks/useToast.jsx'
import { subtractAbsInOrder, truncateDecimals, formatDecimalInput } from '@/utils/utils'
import { addMarginToIsolatedPosition } from '@/api/contract.js'
import { useTranslation } from 'react-i18next'
import { ps } from '@/utils/size-matters'
import { proportStyles } from '@/styles/proportStyles'
import AppText, { useAppFontStyle } from '@/components/AppText'

/** 维持保证金：优先用持仓里的维持保证金率，其次接口字段名 holdMarginRate，最后用 maintMargin */
const resolveMaintenanceMargin = (position, positionValue) => {
    const ratioRaw = Number(position?.holdMarginRatio)
    const ratioAlt = Number(position?.holdMarginRate)
    const ratio = Number.isFinite(ratioRaw) && ratioRaw > 0 ? ratioRaw : ratioAlt
    if (Number.isFinite(ratio) && ratio > 0) {
        return positionValue * ratio
    }
    const mm = Number(position?.maintMargin)
    if (Number.isFinite(mm) && mm > 0) {
        return mm
    }
    return null
}

const formatDisplayLiq = (raw) => {
    if (raw == null || raw === '') return '--'
    const n = Number(raw)
    if (!Number.isFinite(n) || n === 0) return '--'
    return truncateDecimals(n, 2)
}

const ContractAdjustMarginDialog = forwardRef((props, ref) => {
    const [currentPosition, setCurrentPosition] = useState({})
    const { t } = useTranslation()
    const adjustOpctions = [
        { label: t('swaptrade_token_detail_list_textarea_add'), key: 'addMargin' },
        { label: t('swaptrade_token_detail_list_textarea_reduce'), key: 'reduceMargin' },
    ]
    const [changeSelected, setChangeSelected] = useState(adjustOpctions[0])
    const [maxAdjustableMargin, setMaxAdjustableMargin] = useState(0)
    const [marginNumber, setMarginNumber] = useState('')
    const bottomSheetRef = useRef(null)
    const unsubscribeRef = useRef(null)
    const inputFontStyle = useAppFontStyle({
        fontFamily: 'regular',
        useFontForAllLanguages: true,
    })
    const toast = useToast()
    // 计算最大可调整保证金金额
    const getMaxAdjustableMargin = useCallback(() => {
        if (changeSelected.key === 'addMargin') {
            // 增加保证金，最大可增加金额为用户余额（不再减去当前保证金）
            return Number(maxAdjustableMargin)
        } else {
            // 减少保证金
            // console.log('减少保证金', currentPosition.posMargin, currentPosition.useMargin)
            // 检查 posMargin 是否等于 useMargin
            if (Number(currentPosition.posMargin) <= Number(currentPosition.useMargin)) {
                // 如果相等，则不允许减少保证金
                return 0
            } else {
                // 如果不相等，可减少的保证金为两者之差，使用subtractAbsInOrder方法处理
                return Number(
                    subtractAbsInOrder(currentPosition.posMargin, currentPosition.useMargin),
                )
            }
        }
    }, [
        changeSelected.key,
        maxAdjustableMargin,
        currentPosition.posMargin,
        currentPosition.useMargin,
    ])

    const handleAllBtn = () => {
        if (changeSelected.key === 'addMargin') {
            // 增加保证金时，点击"全部"显示用户可用余额（不做任何处理）
            const maxAddable = getMaxAdjustableMargin()
            setMarginNumber(maxAddable.toString())
        } else {
            // 减少保证金时，显示最大可减少金额（不做任何处理）
            const maxReducible = getMaxAdjustableMargin()
            if (maxReducible > 0) {
                setMarginNumber(maxReducible.toString())
            }
        }
    }

    /**
     * 计算调整后的强平价格
     *
     * 公式说明：
     * - 多仓强平价格 = 开仓价 * (1 - (总保证金-维持保证金)/开仓价值)
     * - 空仓强平价格 = 开仓价 * (1 + (总保证金-维持保证金)/开仓价值)
     *
     * 其中：
     * - 维持保证金 = 持仓总价值 * holdMarginRatio（或 holdMarginRate）；若无比率则用 maintMargin
     * - 持仓总价值 = currentPosition.nowAmtTotal
     *
     * 总保证金会根据用户的操作动态变化：
     * - 增加保证金: currentPosition.posMargin + 用户输入的值
     * - 减少保证金: currentPosition.posMargin - 用户输入的值
     */
    const calculateLiquidationPrice = (adjustedAmount) => {
        const fallbackLiq = formatDisplayLiq(currentPosition?.liqPrice)
        if (!currentPosition?.symbol || adjustedAmount === '') {
            return fallbackLiq
        }

        const amount = Number(adjustedAmount) || 0
        if (amount === 0) {
            return fallbackLiq
        }

        let totalMargin

        // 根据选择的类型确定总保证金
        if (changeSelected.key === 'addMargin') {
            // 增加保证金
            totalMargin = Number(currentPosition.posMargin) + amount
        } else {
            // 减少保证金
            totalMargin = Number(currentPosition.posMargin) - amount
            // 确保总保证金不小于维持保证金
            if (totalMargin < Number(currentPosition.useMargin)) {
                totalMargin = Number(currentPosition.useMargin)
            }
        }

        // 持仓总价值（作公式分母，须为有限正数）
        const positionValue = Number(currentPosition.nowAmtTotal)
        if (!Number.isFinite(positionValue) || positionValue <= 0) {
            return fallbackLiq
        }

        const maintenanceMargin = resolveMaintenanceMargin(currentPosition, positionValue)
        if (maintenanceMargin == null) {
            return fallbackLiq
        }

        // 可用保证金余额（总保证金-维持保证金）
        const availableMargin = totalMargin - maintenanceMargin

        const avgPrice = Number(currentPosition.avgPrice)
        if (!Number.isFinite(avgPrice) || avgPrice <= 0) {
            return fallbackLiq
        }

        let liquidationPrice

        if (Number(currentPosition.longFlag) === 1) {
            // 多仓
            // 多仓强平价格 = 开仓价 * (1 - (总保证金-维持保证金)/开仓价值)
            liquidationPrice = avgPrice * (1 - availableMargin / positionValue)
        } else {
            // 空仓
            // 空仓强平价格 = 开仓价 * (1 + (总保证金-维持保证金)/开仓价值)
            liquidationPrice = avgPrice * (1 + availableMargin / positionValue)
        }

        // 无法得到有限非负强平价时，与列表展示一致退回服务端强平价或占位
        if (!Number.isFinite(liquidationPrice) || liquidationPrice < 0) {
            return fallbackLiq
        }
        return truncateDecimals(liquidationPrice, 2)
    }

    const handleBottomChanges = (visible) => {
        if (visible) {
            setChangeSelected(adjustOpctions[0])

            unsubscribeRef.current = pubSub.subscribe('balanceData', (data) => {
                setMaxAdjustableMargin(data?.availableBalance)
            })
        } else {
            setMarginNumber('') //清空
            if (unsubscribeRef.current) {
                unsubscribeRef.current()
                unsubscribeRef.current = null
            }
        }
    }

    const handleCorfirm = () => {
        let params = {
            posId: currentPosition.id,
            amt: marginNumber,
            optType: changeSelected.key === 'addMargin' ? 1 : 2,
        }
        addMarginToIsolatedPosition(params)
            .then((res) => {
                toast.show({
                    message:
                        t('a11y_web_icon_success_universal_default') +
                        changeSelected.label +
                        t('stonks_margin') +
                        marginNumber +
                        'USDT',
                    type: 'success',
                    // duration: 2000,
                    // position: 'top',
                    // offset: -80,
                })
                bottomSheetRef.current?.close()
            })
            .catch((err) => {
                toast.show({
                    message:
                        t('commonall_resultpage_tag_failed') +
                        changeSelected.label +
                        t('stonks_margin') +
                        marginNumber +
                        'USDT',
                    // type: 'error',
                    // duration: 2000,
                    // position: 'top',
                    // offset: -80,
                })
            })
    }

    useImperativeHandle(ref, () => ({
        open: (data) => {
            setCurrentPosition(data)
            bottomSheetRef.current?.open()
        },
    }))
    return (
        <BottomCard ref={bottomSheetRef} handleChanges={handleBottomChanges}>
            <View>
                <View className="flex-row items-center justify-between">
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text] font-[600]"
                        style={proportStyles.fs16}
                    >
                        {t('stonks_adjust_margin')}
                    </AppText>
                </View>
            </View>
            <View style={proportStyles.mt20}>
                <AppText
                    fontFamily="medium"
                    className="text-[--color-text-subtle] font-[400]"
                    style={[proportStyles.fs14, proportStyles.mb9]}
                >
                    {t('swaptrade_input_placeholder_label_total')}(USDT)
                </AppText>
                <View
                    className="bg-[--color-background-primary50] flex-row items-center justify-between"
                    style={[proportStyles.p12, proportStyles.br5]}
                >
                    <DropdownSelector
                        renderTrigger={() => (
                            <View>
                                <View
                                    className="flex-row items-center justify-between bg-[--color-background-primary50]"
                                    style={proportStyles.br5}
                                >
                                    <AppText
                                        fontFamily="medium"
                                        className="text-[--color-text] font-[500]"
                                        style={[proportStyles.fs14, proportStyles.lh16]}
                                    >
                                        {changeSelected.label}
                                    </AppText>
                                    <Icon size={ps(16)} color="--color-text" icon="&#xe638;" />
                                </View>
                            </View>
                        )}
                        renderItem={(item) => (
                            <View
                                className="w-full flex-row justify-center items-center"
                                style={[proportStyles.ph8, proportStyles.pv8]}
                            >
                                <AppText
                                    fontFamily="medium"
                                    className="text-[--color-text] font-[400]"
                                    style={proportStyles.fs14}
                                >
                                    {item.label}
                                </AppText>
                            </View>
                        )}
                        dropdownStyle={styles.dropdown}
                        options={adjustOpctions}
                        disabledKeys={[
                            subtractAbsInOrder(
                                currentPosition.posMargin,
                                currentPosition.useMargin,
                            ) <= 0 && 'reduceMargin',
                        ]}
                        defaultSelectedKey={changeSelected.key}
                        onSelect={(opction) => {
                            setChangeSelected(opction)
                            // console.log('选中:', key, opction)
                        }}
                    />

                    <Input
                        variant="outline"
                        isDisabled={false}
                        isInvalid={false}
                        isReadOnly={false}
                        className="w-full border-0 h-[20px] ml-[5px] flex-1"
                    >
                        <InputField
                            placeholder="0"
                            keyboardType="numeric"
                            maxLength={11}
                            style={[inputFontStyle]}
                            value={marginNumber}
                            placeholderTextColor="#afafaf"
                            onChangeText={(number) => {
                                if (Number(number) > getMaxAdjustableMargin()) {
                                    setMarginNumber(getMaxAdjustableMargin().toString())
                                    return
                                } else {
                                    setMarginNumber(formatDecimalInput(number, 2).toString())
                                }
                            }}
                            className="text-[--color-text]"
                        />
                    </Input>
                    <Pressable
                        onPress={() => {
                            // 全部
                            handleAllBtn()
                        }}
                    >
                        <AppText
                            fontFamily="medium"
                            className="text-[#4A99E9] font-[400]"
                            style={proportStyles.fs14}
                        >
                            {t('commonall_column_tab_all')}
                        </AppText>
                    </Pressable>
                </View>
                <View style={proportStyles.mt20}>
                    <View className="flex-row items-center justify-between py-1">
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text-subtle] font-[400]"
                            style={proportStyles.fs12}
                        >
                            {t('stonks_current_position_margin')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            useFontForAllLanguages
                            className="text-[--color-text] font-[600]"
                            style={proportStyles.fs12}
                        >
                            {currentPosition.posMargin + ' USDT'}
                        </AppText>
                    </View>
                    <View className="flex-row items-center justify-between py-3">
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text-subtle] font-[400]"
                            style={proportStyles.fs12}
                        >
                            {t('commonall_enterfield_btn_max') + changeSelected.label}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            useFontForAllLanguages
                            className="text-[--color-text] font-[600]"
                            style={proportStyles.fs12}
                        >
                            {getMaxAdjustableMargin() + ' USDT'}
                        </AppText>
                    </View>
                    <View className="flex-row items-center justify-between py-1">
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text-subtle] font-[400]"
                            style={proportStyles.fs12}
                        >
                            {t('stonks_est_liq_price_after_adjustment')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[600]"
                            style={proportStyles.fs12}
                            useFontForAllLanguages
                        >
                            {calculateLiquidationPrice(marginNumber) + ' USDT'}
                        </AppText>
                    </View>
                </View>
                <View style={proportStyles.pt20}>
                    <Button
                        title={t('commonall_filter_btn_apply')}
                        type={marginNumber ? 'black' : 'disable'}
                        isDisabled={!marginNumber} // 禁用
                        isRounded
                        fontColor={'#000000'}
                        style={
                            marginNumber
                                ? {
                                      backgroundColor: '#BCFF2F',
                                  }
                                : undefined
                        }
                        onPress={() => {
                            handleCorfirm()
                        }}
                    ></Button>
                </View>
            </View>
        </BottomCard>
    )
})

const styles = {
    dropdown: {
        top: ps(25),
        left: ps(-5),
        minWidth: ps(100),
    },
}

export default ContractAdjustMarginDialog
