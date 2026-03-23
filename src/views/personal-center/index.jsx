import React, { useCallback, useMemo, useState, useRef, useEffect } from 'react'
import { View, Text, TouchableOpacity, ScrollView, Image } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { jsTheme } from '@/theme/jstheme'
import { obfuscateEmail } from '@/utils/utils'
import { clearSessionAndLogout } from '@/utils/logout'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { clearUser, setLoginOrRegister } from '@/store/slices/userslices'
import { useFocusEffect, useIsFocused } from '@react-navigation/native'
import { getUserType } from '@/api/auth'
import { getTransferInfo, xcardRechargeRate } from '@/api/xcard'

import {
    Button as UIButton,
    ButtonText,
    ButtonSpinner,
    ButtonIcon,
    ButtonGroup,
} from '@/components/ui/button'
import Button from '@/components/Button'
import {
    PersonalTransferIcon,
    CardManageIcon,
    RwaIcon,
    RwaContractIcon,
    SpotContractIcon,
    AnnouncementCenterIcon,
    WelfareCenterIcon,
    MaiPointIcon,
    SecurityCenterIcon,
    OnlineServiceIcon,
    PreferenceSettingIcon,
    CheckVersionIcon,
    RechargeRecordIcon,
    WithdrawalRecordIcon,
    TransferRecordIcon,
    GlobalRemitIcon,
    WalletIcon,
} from '@/assets/icon'
import { Icon as GUIcon, CloseIcon } from '@/components/ui/icon'
import { Heading } from '@/components/ui/heading'
import {
    Modal,
    ModalBackdrop,
    ModalContent,
    ModalCloseButton,
    ModalHeader,
    ModalBody,
    ModalFooter,
} from '@/components/ui/modal'
import CardBindingPop from '@/views/accont/components/CardBindingPop'
import NotYetOpen from '@/components/NotYetOpen'

const QUICK_ACCESS_ITEMS = [
    {
        key: 'recharge',
        label: '充值',
        labelKey: 'commonall_column_tab_receive',
        icon: <RechargeRecordIcon size={22} />,
        needLogin: true,
    },
    {
        key: 'withdrawal',
        label: '提现',
        labelKey: 'account_asset_withdraw',
        icon: <WithdrawalRecordIcon size={22} />,
        needLogin: true,
    },
    {
        key: 'campaign',
        label: '划转',
        labelKey: 'account_asset_transfer',
        icon: <PersonalTransferIcon size={22} />,
        needLogin: true,
    },
    {
        key: 'wallet',
        label: '钱包',
        labelKey: 'commonall_enterfield_title_wallet',
        icon: <WalletIcon size={22} />,
        needLogin: true,
    },
    // {
    //     key: 'TransferRecord',
    //     label: '全球速汇',
    //     labelKey: 'xcard_transfer',
    //     icon: <GlobalRemitIcon size={22} />,
    //     needLogin: true,
    // },
    // {
    //     key: 'CardManage',
    //     label: '卡片管理',
    //     labelKey: 'xcard_card_management',
    //     icon: <CardManageIcon size={22} />,
    //     needLogin: true,
    // },
]

const POPULAR_ITEMS = [
    {
        key: 'deposit',
        label: 'RWA',
        labelKey: 'personal_center_rwa',
        icon: <RwaIcon size={22} />,
        needLogin: false,
    },
    {
        key: 'withdraw',
        label: 'RWA合约',
        labelKey: 'personal_center_rwa_contract',
        icon: <RwaContractIcon size={22} />,
        needLogin: false,
    },
    {
        key: 'transfer',
        label: '币币合约',
        labelKey: 'personal_center_spot_contract',
        icon: <SpotContractIcon size={22} />,
        needLogin: false,
    },
]

// 更多
const MORE_ITEMS = [
    {
        key: 'announcement',
        label: '公告中心',
        labelKey: 'account_asset_announcement_center',
        icon: <AnnouncementCenterIcon size={22} />,
        needLogin: false,
    },
    {
        key: 'welfare',
        label: '福利中心',
        labelKey: 'personal_center_welfare_center',
        icon: <WelfareCenterIcon size={22} />,
        needLogin: false,
    },
    {
        key: 'maipoint',
        label: '麦点',
        labelKey: 'personal_center_maipoint',
        icon: <MaiPointIcon size={22} />,
        needLogin: false,
    },
]

// 帮助
const HELP_ITEMS = [
    // {
    //     key: 'security',
    //     label: '安全中心',
    //     labelKey: 'account_asset_security_center',
    //     icon: <SecurityCenterIcon size={22} />,
    //     needLogin: true,
    // },
    // {
    //     key: 'online',
    //     label: '在线客服',
    //     labelKey: 'account_asset_online_support',
    //     icon: <OnlineServiceIcon size={22} />,
    //     needLogin: false,
    // },
    {
        key: 'preference',
        label: '偏好设置',
        labelKey: 'account_asset_preference_settings',
        icon: <PreferenceSettingIcon size={22} />,
        needLogin: false,
    },
    {
        key: 'check',
        label: '检查更新',
        labelKey: 'account_asset_version_history',
        icon: <CheckVersionIcon size={22} />,
        needLogin: false,
    },
]
export default function PersonalCenter({ navigation }) {
    const dispatch = useDispatch()
    const insets = useSafeAreaInsets()
    const userInfo = useSelector((state) => state.user.userInfo)
    const theme = useSelector((state) => state.user.theme)
    const isLogin = useSelector((state) => state.user.isLoggedIn)
    const colors = jsTheme[theme]
    const isFocused = useIsFocused()
    const isUserRechageRef = useRef(null)
    // 当前用户来源
    const [userType, setUserType] = useState(null)
    const [notYetOpenSheet, setNotYetOpenSheet] = useState({ visible: false, presentKey: 0 })
    const [bindCardPopVisible, setBindCardPopVisible] = useState(false)
    const [bindCardPresentKey, setBindCardPresentKey] = useState(0)

    const { t } = useTranslation()
    const [logOutModal, setLogOutModal] = useState(false)

    useEffect(() => {
        if (!userInfo?.email) return
        getUserType({ email: userInfo?.email })
            .then((res) => {
                console.log('[ getUserType ] >', res)
                setUserType(res.data?.userType) //res.data?.userType
            })
            .catch((err) => {
                console.log('获取用户来源失败', err)
            })
        xcardRechargeRate().then((res) => {
            isUserRechageRef.current = res.data?.hasBindCard
        })
    }, [isFocused, userInfo?.email])

    const handleQuickItemPress = useCallback(
        (item) => {
            switch (item.key) {
                case 'recharge':
                    if (userType == null) return
                    console.log('[ userType ] >', userType)
                    // 判断当前用户来源 1:老用户 2:xcard用户
                    if (userType && userType === 1) {
                        navigation.navigate('SelectAssetScreen', {
                            type: 'receive',
                        })
                        return
                    }
                    if (isUserRechageRef.current === null) {
                        return
                    }
                    console.log('[ isUserRechageRef ] >', isUserRechageRef.current, userType)
                    if (isUserRechageRef.current) {
                        navigation.navigate('SelectAssetScreen', {
                            type: 'receive',
                        })
                    } else {
                        setBindCardPresentKey((k) => k + 1)
                        setBindCardPopVisible(true)
                    }
                    break
                case 'withdrawal':
                    navigation.navigate('SelectAssetScreen', {
                        type: 'send',
                    })
                    break
                case 'campaign':
                    if (userType && userType === 1) {
                        setNotYetOpenSheet((s) => ({
                            visible: true,
                            presentKey: s.presentKey + 1,
                        }))
                        return
                    }
                    navigation.navigate('Transfer')
                    break
                case 'wallet':
                    if (userType && userType === 1) {
                        setNotYetOpenSheet((s) => ({
                            visible: true,
                            presentKey: s.presentKey + 1,
                        }))
                        return
                    }
                    navigation.navigate('BottomTabs', { screen: 'WalletH5Page' })
                    break
                default:
                    console.log('Quick item pressed:', item.key)
            }
        },
        [navigation, userType],
    )

    const handlePopularItemPress = (item) => {
        console.log('Popular item pressed:', item.key)
        // TODO: 根据实际业务路由补充 navigation.navigate
    }

    const handleMoreItemPress = (item) => {
        console.log('More item pressed:', item.key)
        // TODO: 根据实际业务路由补充 navigation.navigate
    }

    const handleHelpItemPress = (item) => {
        switch (item.key) {
            case 'security':
                navigation.navigate('AccountSecurity')
                break
            case 'online':
                // 这里可以根据实际业务跳转到在线客服页面
                console.log('Online support pressed')
                break
            case 'preference':
                navigation.navigate('PreferenceSettings')
                break
            case 'check':
                navigation.navigate('About')
                break
            default:
                console.log('Help item pressed:', item.key)
        }
    }

    const logOut = async () => {
        setLogOutModal(false)
        await clearSessionAndLogout()
        navigation.reset({
            index: 0,
            routes: [{ name: 'Login' }],
        })
    }

    const renderGridItem = (item, onPress) => {
        return (
            <TouchableOpacity
                key={item.key}
                activeOpacity={0.8}
                style={{ marginBottom: 24 }}
                className="items-center w-1/4"
                onPress={onPress ? () => onPress(item) : undefined}
            >
                <View
                    className="items-center justify-center "
                    style={{
                        marginBottom: 8,
                    }}
                >
                    {item.icon}
                </View>
                <Text
                    numberOfLines={1}
                    className="text-[12px] font-[400] leading-normal text-center text-[--color-text]"
                    style={{ color: colors.colorText }}
                >
                    {item.labelKey ? t(item.labelKey) : item.label}
                </Text>
            </TouchableOpacity>
        )
    }

    const getAvailableQuickEntries = useCallback(() => {
        let NEED_RENDER

        if (isLogin) {
            NEED_RENDER = QUICK_ACCESS_ITEMS
        } else {
            NEED_RENDER = QUICK_ACCESS_ITEMS.filter((item) => !item.needLogin === true)
        }

        if (NEED_RENDER.length === 0) return null

        return (
            <View style={{ marginBottom: 40 }}>
                <Text
                    className="text-[16px] font-[400] leading-normal"
                    style={{ color: colors.colorTextPrimary, marginBottom: 25 }}
                >
                    {t('personal_center_common_functions')}
                </Text>
                <View className="flex-row flex-wrap">
                    {NEED_RENDER.map((item) => renderGridItem(item, handleQuickItemPress))}
                </View>
            </View>
        )
    }, [isLogin, theme, t, handleQuickItemPress])

    const getAvailablePopularEntries = useCallback(() => {
        let NEED_RENDER

        if (isLogin) {
            NEED_RENDER = POPULAR_ITEMS
        } else {
            NEED_RENDER = POPULAR_ITEMS.filter((item) => !item.needLogin === true)
        }
        console.log('POPULAR_ITEMS', NEED_RENDER)
        if (NEED_RENDER.length === 0) return null

        return (
            <View style={{ marginBottom: 40 }}>
                <Text
                    className="text-[16px] font-[400] leading-normal"
                    style={{ color: colors.colorTextPrimary, marginBottom: 25 }}
                >
                    {t('personal_center_trading')}
                </Text>
                <View className="flex-row flex-wrap">
                    {NEED_RENDER.map((item) => renderGridItem(item, handlePopularItemPress))}
                </View>
            </View>
        )
    }, [isLogin, theme, t])

    const getAvailableMoreEntries = useCallback(() => {
        let NEED_RENDER

        if (isLogin) {
            NEED_RENDER = MORE_ITEMS
        } else {
            NEED_RENDER = MORE_ITEMS.filter((item) => !item.needLogin === true)
        }

        if (NEED_RENDER.length === 0) return null

        return (
            <View style={{ marginBottom: 40 }}>
                <Text
                    className="text-[16px] font-[400] leading-normal"
                    style={{ color: colors.colorTextPrimary, marginBottom: 25 }}
                >
                    {t('personal_center_more')}
                </Text>
                <View className="flex-row flex-wrap">
                    {NEED_RENDER.map((item) => renderGridItem(item, handleMoreItemPress))}
                </View>
            </View>
        )
    }, [isLogin, theme, t])

    const getAvailableHelpEntries = useCallback(() => {
        let NEED_RENDER

        if (isLogin) {
            NEED_RENDER = HELP_ITEMS
        } else {
            NEED_RENDER = HELP_ITEMS.filter((item) => !item.needLogin === true)
        }

        if (NEED_RENDER.length === 0) return null

        return (
            <View style={{ marginBottom: 40 }}>
                <Text
                    className="text-[16px] font-[400] leading-normal"
                    style={{ color: colors.colorTextPrimary, marginBottom: 25 }}
                >
                    {t('personal_center_help')}
                </Text>
                <View className="flex-row flex-wrap">
                    {NEED_RENDER.map((item) => renderGridItem(item, handleHelpItemPress))}
                </View>
            </View>
        )
    }, [isLogin, theme, t])

    return (
        <View className="flex-1 bg-[--color-bg]" style={{ paddingBottom: insets.bottom }}>
            <ScrollView
                bounces={false}
                className="flex-1 px-5"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 40 }}
            >
                {/* 用户信息卡片 */}
                <TouchableOpacity
                    activeOpacity={0.8}
                    className="flex-row items-center py-[14px] rounded-2xl mb-6"
                    style={
                        {
                            // borderColor: colors.colorBorderLine,
                            // backgroundColor: colors.colorBackgroundPrimary50,
                        }
                    }
                >
                    <Image
                        style={{
                            width: 60,
                            height: 60,
                            borderRadius: 30,
                            marginRight: 16,
                        }}
                        source={{
                            uri:
                                'https://api.dicebear.com/9.x/identicon/png?seed=' +
                                userInfo?.email,
                        }}
                        contentFit="contain"
                    />

                    {isLogin ? (
                        <View className="flex-col flex-1">
                            <Text
                                className="text-[18px] font-[600] leading-normal"
                                style={{ color: colors.colorTextPrimary, marginBottom: 2 }}
                                numberOfLines={1}
                            >
                                {obfuscateEmail(userInfo.email)}
                            </Text>
                            <Text
                                className="text-[12px] font-[400] leading-normal"
                                style={{ color: colors.colorTextWeak, marginBottom: 6 }}
                            >
                                UID: {userInfo.id}
                            </Text>

                            {/* <View
                                className="flex-row items-center justify-center border"
                                style={{
                                    borderColor: colors.colorTextGreen,
                                    paddingHorizontal: 8,
                                    paddingVertical: 2,
                                    borderRadius: 4,
                                    alignSelf: 'flex-start',
                                }}
                            >
                                <Text
                                    className="text-[10px] font-[400] leading-normal"
                                    style={{ color: colors.colorTextGreenDeep }}
                                >
                                    {userInfo.email_verified ? '已认证' : '未认证'}
                                </Text>
                            </View> */}
                        </View>
                    ) : (
                        <View
                            className="flex-1 flex flex-col gap-[8px] justify-between"
                            // style={{ backgroundColor: 'green', width: 30 }}
                        >
                            <View style={{ width: '65%' }}>
                                <Text className="text-[18px] text-[--color-text] font-[600] leading-normal">
                                    欢迎使用 MSX
                                </Text>
                            </View>
                            <View style={{ width: '65%' }}>
                                <Text className="text-[12px] text-wrap font-[400] text-[--color-text-weak] leading-normal">
                                    {t('stonks_brand_slogan')}
                                </Text>
                            </View>
                        </View>
                    )}

                    {/* <Icon icon={'\ue613'} size={16} style={{ color: colors.colorIconSubtle }} /> */}
                </TouchableOpacity>

                {!isLogin && (
                    <View className="mb-[32px] flex-row justify-between flex-nowrap flex-shrink-0">
                        <View style={{ width: '46%' }}>
                            <Button
                                // onClick={() => setIsPayPassword(true)}
                                onPress={() => {
                                    dispatch(setLoginOrRegister('register'))
                                    navigation.navigate('Login')
                                }}
                                isRounded
                                style={{
                                    backgroundColor: jsTheme[theme].btnBgColor,
                                }}
                                fontColor="--bg-color"
                                title={t('commonall_modal_btn_sign_in')}
                            ></Button>
                        </View>
                        <View style={{ width: '46%' }}>
                            <Button
                                // onClick={() => setIsPayPassword(true)}
                                onPress={() => {
                                    dispatch(setLoginOrRegister('login'))
                                    navigation.navigate('Login')
                                }}
                                isRounded
                                style={{
                                    backgroundColor: jsTheme[theme].colorBackgroundPrimary300,
                                }}
                                title={t('commonall_modal_btn_log_in')}
                            ></Button>
                        </View>
                    </View>
                )}

                {/* 快捷入口 */}

                {getAvailableQuickEntries()}

                {/* Popular 区域 */}

                {/* {getAvailablePopularEntries()} */}

                {/* 更多 */}

                {/* {getAvailableMoreEntries()} */}

                {/* 帮助 */}

                {getAvailableHelpEntries()}

                {isLogin && (
                    <Button
                        // onClick={() => setIsPayPassword(true)}
                        onPress={() => setLogOutModal(true)}
                        isRounded
                        style={{
                            backgroundColor:
                                theme == 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(248,248,248,1)',
                        }}
                        title={t('log_out')}
                    ></Button>
                )}

                <Modal
                    isOpen={logOutModal}
                    onClose={() => {
                        setLogOutModal(false)
                    }}
                    size="md"
                >
                    <ModalBackdrop className="bg-[#222]" />
                    <ModalContent className="bg-[--bg-color] border-0">
                        <ModalHeader>
                            <Heading size="md" className="text-[--color-text]">
                                {t('log_out')}
                            </Heading>
                            <ModalCloseButton>
                                <GUIcon
                                    as={CloseIcon}
                                    size="md"
                                    className="stroke-background-400 group-[:hover]/modal-close-button:stroke-background-700 group-[:active]/modal-close-button:stroke-background-900 group-[:focus-visible]/modal-close-button:stroke-background-900"
                                />
                            </ModalCloseButton>
                        </ModalHeader>
                        <ModalBody className="py-6">
                            <Text className="text-[--color-text] font-bold text-[18px] ">
                                {t('log_out_tip')}
                            </Text>
                        </ModalBody>
                        <ModalFooter>
                            <UIButton
                                onPress={() => {
                                    setLogOutModal(false)
                                }}
                            >
                                <ButtonText className="text-[--color-text]">
                                    {t('colisting_general_btn_cancel')}
                                </ButtonText>
                            </UIButton>
                            <UIButton
                                className="ml-2 border rounded-full"
                                onPress={() => {
                                    logOut()
                                }}
                            >
                                <ButtonText className="text-[--color-text-error]">
                                    {t('ok_component_okline_common_confirm')}
                                </ButtonText>
                            </UIButton>
                        </ModalFooter>
                    </ModalContent>
                </Modal>
                {/*  */}
                <CardBindingPop
                    open={bindCardPopVisible}
                    presentKey={bindCardPresentKey}
                    onClose={() => setBindCardPopVisible(false)}
                    onConfirm={() => {
                        setBindCardPopVisible(false)
                        navigation.navigate('BottomTabs', { screen: 'WalletH5Page' })
                    }}
                    content={t('xcard_bind_card_before_recharge')}
                />
                <NotYetOpen
                    open={notYetOpenSheet.visible}
                    presentKey={notYetOpenSheet.presentKey}
                    onClose={() => setNotYetOpenSheet((s) => ({ ...s, visible: false }))}
                />
            </ScrollView>
        </View>
    )
}
