import React, {
    useState,
    useEffect,
    forwardRef,
    useCallback,
    useRef,
    useImperativeHandle,
} from 'react'
import BottomCard from '@/components/BottomCard'
import SettingRow from '@/components/SettingRow'
import Icon from '@/components/Icon'
import { Pressable, View, Text, TouchableOpacity } from 'react-native'
import DropdownSelector from '@/components/DropdownSelector'
import { Input, InputField } from '@/components/ui'
import Button from '@/components/Button'
import { pubSub } from '@/views/contract/utils/pubsub'
import { useToast } from '@/hooks/useToast.jsx'
import { useSelector } from 'react-redux'
import { subtractAbsInOrder, truncateDecimals, formatDecimalInput } from '@/utils/utils'
import { addMarginToIsolatedPosition } from '@/api/contract.js'
import { useTranslation } from 'react-i18next'
import { scale, verticalScale } from '@/utils/size-matters'
const ContractAdjustMarginDialog = forwardRef((props, ref) => {
    const [currentPosition, setCurrentPosition] = useState({})
    const { t } = useTranslation()
    const adjustOpctions = [
        { label: t('swaptrade_token_detail_list_textarea_add'), key: 'addMargin' },
        { label: t('swaptrade_token_detail_list_textarea_reduce'), key: 'reduceMargin' },
    ]
    const [changeSelected, setChangeSelected] = useState(adjustOpctions[0])
    const [maxAdjustableMargin, setMaxAdjustableMargin] = useState(0)
    const stonkList = useSelector((state) => state.contract.stonkList)
    const [contractDetail, setContractDetail] = useState({})
    const [marginNumber, setMarginNumber] = useState('')
    const bottomSheetRef = useRef(null)
    const unsubscribeRef = useRef(null)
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
     * - 维持保证金 = 持仓总价值 * 维持保证金率
     * - 持仓总价值 = currentPosition.nowAmtTotal
     * - 维持保证金率 = contractDetail.holdMarginRate
     *
     * 总保证金会根据用户的操作动态变化：
     * - 增加保证金: currentPosition.posMargin + 用户输入的值
     * - 减少保证金: currentPosition.posMargin - 用户输入的值
     */
    const calculateLiquidationPrice = (adjustedAmount) => {
        console.log('adjustedAmount', currentPosition, contractDetail, adjustedAmount)

        if (!currentPosition || !contractDetail || adjustedAmount === '') {
            return currentPosition.liqPrice || '--'
        }

        const amount = Number(adjustedAmount) || 0
        if (amount === 0) {
            return currentPosition.liqPrice || '--'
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

        // 持仓总价值
        const positionValue = Number(currentPosition.nowAmtTotal)
        // 维持保证金 = 持仓总价值 * 维持保证金率
        const maintenanceMargin = positionValue * Number(contractDetail.holdMarginRate)

        // 可用保证金余额（总保证金-维持保证金）
        const availableMargin = totalMargin - maintenanceMargin

        let liquidationPrice

        if (Number(currentPosition.longFlag) === 1) {
            // 多仓
            // 多仓强平价格 = 开仓价 * (1 - (总保证金-维持保证金)/开仓价值)
            liquidationPrice =
                Number(currentPosition.avgPrice) * (1 - availableMargin / positionValue)
        } else {
            // 空仓
            // 空仓强平价格 = 开仓价 * (1 + (总保证金-维持保证金)/开仓价值)
            liquidationPrice =
                Number(currentPosition.avgPrice) * (1 + availableMargin / positionValue)
        }

        // 处理极端情况和格式化结果
        if (isNaN(liquidationPrice) || !isFinite(liquidationPrice) || liquidationPrice < 0) {
            return '0'
        }

        // 如果输入金额大于0（不管是增加还是减少保证金），都使用 truncateDecimals 格式化为两位小数
        if (amount > 0) {
            return truncateDecimals(liquidationPrice, 2)
        } else {
            // 其他情况保持原样
            return liquidationPrice.toString()
        }
    }

    const handleBottomChanges = (visible) => {
        if (visible) {
            stonkList.map((item) => {
                if (item.symbol === currentPosition.symbol) {
                    setContractDetail(item)
                }
            })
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
                        'USD',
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
                        'USD',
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
        <BottomCard ref={bottomSheetRef} snapPoints={['48%']} handleChanges={handleBottomChanges}>
            <View className="px-3">
                <SettingRow
                    leftContent={{
                        value: t('stonks_adjust_margin'),
                        size: 'lg',
                        weight: 'bold',
                    }}
                    rightContent={{
                        icon: (
                            <Pressable onPress={() => bottomSheetRef.current?.close()}>
                                <Icon size={scale(22)} color="--color-text" icon="&#xe63e;" />
                            </Pressable>
                        ),
                    }}
                />
            </View>
            <View className="px-3 mt-[20px] ">
                <Text className="text-[--color-text-subtle] text-[14px] font-[400] mb-[9px]">
                    {t('swaptrade_input_placeholder_label_total')}(USDT)
                </Text>
                <View className="p-[12px] bg-[--color-background-primary50] rounded-[5px] flex-row items-center justify-between">
                    <DropdownSelector
                        renderTrigger={() => (
                            <View>
                                <View className="flex-row items-center justify-between bg-[--color-background-primary50] rounded-[5px]">
                                    <Text className="text-[--color-text] leading-[16px] text-[14px] font-[500]">
                                        {changeSelected.label}
                                    </Text>
                                    <Icon size={16} color="--color-text" icon="&#xe638;" />
                                </View>
                            </View>
                        )}
                        renderItem={(item) => (
                            <View className="w-[100%] flex-row justify-center items-center px-2 py-2">
                                <Text className="text-[--color-text] text-[14px] font-[400]">
                                    {item.label}
                                </Text>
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
                    <TouchableOpacity
                        onPress={() => {
                            // 全部
                            handleAllBtn()
                        }}
                    >
                        <Text className="text-[#4A99E9] text-[14px] font-[400]">
                            {t('commonall_column_tab_all')}
                        </Text>
                    </TouchableOpacity>
                </View>
                <View className="mt-[20px]">
                    <SettingRow
                        leftContent={{
                            value: t('stonks_current_position_margin'),
                            color: 'grey',
                            size: 'sm',
                        }}
                        rightContent={{
                            value: currentPosition.posMargin + ' USD',
                            size: 'sm',
                            weight: 'bold',
                        }}
                        className="py-1"
                    />
                    <SettingRow
                        leftContent={{
                            value: t('commonall_enterfield_btn_max') + changeSelected.label,
                            color: 'grey',
                            size: 'sm',
                        }}
                        rightContent={{
                            value: getMaxAdjustableMargin() + ' USD',
                            size: 'sm',
                            weight: 'bold',
                        }}
                        className="py-3"
                    />
                    <SettingRow
                        leftContent={{
                            value: t('stonks_est_liq_price_after_adjustment'),
                            color: 'grey',
                            size: 'sm',
                        }}
                        rightContent={{
                            value: calculateLiquidationPrice(marginNumber) + ' USD',
                            size: 'sm',
                            weight: 'bold',
                        }}
                        className="py-1"
                    />
                </View>
                <View className="px-3  pt-[20px] ">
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
        top: verticalScale(25),
        left: scale(-5),
        minWidth: scale(100),
    },
}

export default ContractAdjustMarginDialog
