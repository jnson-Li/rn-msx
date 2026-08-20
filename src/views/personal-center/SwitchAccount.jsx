import React, { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import { useDispatch, useSelector } from 'react-redux'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useTranslation } from 'react-i18next'
import AddIcon from '@/assets/icon/AddIcon'
import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import BottomCard from '@/components/BottomCard'
import BackuconV2 from '@/assets/icon/BackuconV2'
import { Spinner } from '@/components/ui/spinner'
import { getUserProfile } from '@/api/auth'
import { appStore, persistor, resetAppSession } from '@/store'
import { setIsLoggedIn, setLoginOrRegister, setToken, setUserInfo } from '@/store/slices/userslices'
import { useToast } from '@/hooks/useToast'
import { syncToken } from '@/views/webview/sync'
import { clearServiceToken } from '@/utils/intercom'
import {
    getAccountDisplayName,
    getSavedAccounts,
    removeSavedAccount,
    saveAuthenticatedAccount,
} from '@/utils/accountStorage'
import SavedAccountAvatar from './components/SavedAccountAvatar'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const normalizeAccountEmail = (email) =>
    String(email || '')
        .replace(/\s+/g, '')
        .toLowerCase()

export default function SwitchAccount({ navigation }) {
    const dispatch = useDispatch()
    const { t } = useTranslation()
    const toast = useToast()
    const userInfo = useSelector((state) => state.user.userInfo)
    const isLoggedIn = useSelector((state) => state.user.isLoggedIn)
    const sessionToken = useSelector((state) => state.user.token)
    const [accounts, setAccounts] = useState([])
    const [managing, setManaging] = useState(false)
    const [removeTarget, setRemoveTarget] = useState(null)
    const [removing, setRemoving] = useState(false)
    const [loading, setLoading] = useState(true)
    const [switchingAccount, setSwitchingAccount] = useState(null)
    const hasLoadedRef = useRef(false)
    const accountsLoadIdRef = useRef(0)
    const switchingRef = useRef(false)
    const removeSheetRef = useRef(null)

    const currentEmail = normalizeAccountEmail(userInfo?.email)
    const currentAccount = accounts.find((item) => item.email === currentEmail)
    const otherAccounts = accounts.filter((item) => item.email !== currentEmail)

    const loadAccounts = useCallback(async () => {
        const loadId = ++accountsLoadIdRef.current
        const isLatestLoad = () => loadId === accountsLoadIdRef.current

        // 首次进入时展示加载态；从登录页返回时保留现有列表并静默刷新，
        // 避免 AsyncStorage 的短暂读取也把账号卡片替换成 loading，造成闪屏。
        if (!hasLoadedRef.current && isLatestLoad()) {
            setLoading(true)
        }
        try {
            let nextAccounts = await getSavedAccounts()
            const savedCurrentAccount = nextAccounts.find((item) => item.email === currentEmail)
            const needsCurrentAccountSync =
                !savedCurrentAccount || savedCurrentAccount.token !== sessionToken

            // 兼容升级前尚未写入多账号列表的用户，并修复当前账号的历史错绑记录。
            // 同一个 sessionToken 请求资料确认归属后才能落盘，避免拼接两个全局状态。
            if (isLoggedIn && currentEmail && sessionToken && needsCurrentAccountSync) {
                try {
                    const profileRes = await getUserProfile({
                        skipUnauthorizedLogout: true,
                        authToken: sessionToken,
                    })
                    const profileEmail = normalizeAccountEmail(profileRes?.data?.email)
                    const latestSession = appStore.getState().user
                    const sessionIsCurrent =
                        latestSession.isLoggedIn &&
                        latestSession.token === sessionToken &&
                        normalizeAccountEmail(latestSession.userInfo?.email) === currentEmail

                    if (isLatestLoad() && sessionIsCurrent && profileEmail === currentEmail) {
                        await saveAuthenticatedAccount({
                            email: currentEmail,
                            token: sessionToken,
                            profile: profileRes.data,
                        })
                        nextAccounts = await getSavedAccounts()
                    }
                } catch (error) {
                    console.error('[switchAccount] migrate current account failed:', error)
                }
            }

            if (isLatestLoad()) setAccounts(nextAccounts)
        } finally {
            if (isLatestLoad()) {
                hasLoadedRef.current = true
                setLoading(false)
            }
        }
    }, [currentEmail, isLoggedIn, sessionToken])

    useFocusEffect(
        useCallback(() => {
            loadAccounts()
            return () => {
                accountsLoadIdRef.current += 1
            }
        }, [loadAccounts]),
    )

    useLayoutEffect(() => {
        navigation.setOptions({
            title: t('switch_account_title'),
            headerLeft: () => (
                <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
                    <BackuconV2 size={proportionalScale(24)} />
                </Pressable>
            ),
        })
    }, [navigation, t])

    const handleAddAccount = () => {
        dispatch(setLoginOrRegister('login'))
        navigation.navigate('Login', { accountFlow: 'add' })
    }

    const handleAccountPress = async (account) => {
        if (managing || switchingRef.current) return

        switchingRef.current = true
        accountsLoadIdRef.current += 1
        setSwitchingAccount(account)

        try {
            // 记录点击时的会话快照。退出后的空会话同样是合法起点；这里只阻止
            // 请求期间被其他流程真正改写会话，不能强制要求用户仍处于登录状态。
            const initialSession = appStore.getState().user
            const initialSessionSnapshot = {
                isLoggedIn: Boolean(initialSession.isLoggedIn),
                token: String(initialSession.token || ''),
                email: normalizeAccountEmail(initialSession.userInfo?.email),
            }
            const sessionIsUnchanged = () => {
                const latestSession = appStore.getState().user
                return (
                    Boolean(latestSession.isLoggedIn) === initialSessionSnapshot.isLoggedIn &&
                    String(latestSession.token || '') === initialSessionSnapshot.token &&
                    normalizeAccountEmail(latestSession.userInfo?.email) ===
                        initialSessionSnapshot.email
                )
            }

            // 候选 token 只用于本次资料请求，验证完成前不修改全局登录态。
            const profileRes = await getUserProfile({
                skipUnauthorizedLogout: true,
                authToken: account.token,
            })
            if (profileRes?.extra?.code !== 0 || !profileRes?.data) {
                throw new Error(profileRes?.extra?.msg || t('switch_account_failed'))
            }

            const selectedEmail = normalizeAccountEmail(account.email)
            const profileEmail = normalizeAccountEmail(profileRes.data.email)
            if (!selectedEmail || profileEmail !== selectedEmail) {
                const mismatchError = new Error('Saved account token does not match its email')
                mismatchError.isAccountMismatch = true
                throw mismatchError
            }
            if (!sessionIsUnchanged()) {
                throw new Error('Current session changed while validating another account')
            }

            await saveAuthenticatedAccount({
                email: selectedEmail,
                token: account.token,
                profile: profileRes.data,
            })
            if (!sessionIsUnchanged()) {
                throw new Error('Current session changed before account switch was committed')
            }
            await clearServiceToken()
            await AsyncStorage.setItem('token', account.token)
            syncToken(account.token)
            dispatch(resetAppSession())
            dispatch(setToken(account.token))
            dispatch(setIsLoggedIn(true))
            dispatch(setUserInfo(profileRes.data))
            await persistor.flush()

            navigation.reset({
                index: 0,
                routes: [{ name: 'BottomTabs' }],
            })
        } catch (error) {
            const unauthorized =
                error?.isUnauthorized || error?.code === 401 || error?.response?.status === 401
            const accountMismatch = error?.isAccountMismatch === true

            if (unauthorized || accountMismatch) {
                if (accountMismatch) {
                    // 历史数据已把其他账号的 token 绑到该邮箱，先删除错误记录；
                    // 重新验证成功后会用新 token 写回正确映射。
                    try {
                        const nextAccounts = await removeSavedAccount(account.email)
                        setAccounts(nextAccounts)
                    } catch (removeError) {
                        console.error(
                            '[switchAccount] remove mismatched account failed:',
                            removeError,
                        )
                    }
                }
                dispatch(setLoginOrRegister('login'))
                navigation.navigate('ReverifyAccount', { email: account.email })
                return
            }

            console.error('[switchAccount] validate token failed:', error)
            toast.show({ message: t('switch_account_failed'), type: 'error' })
        } finally {
            switchingRef.current = false
            setSwitchingAccount(null)
        }
    }

    const openRemoveSheet = (account) => {
        setRemoveTarget(account)
        removeSheetRef.current?.open()
    }

    const handleRemove = async () => {
        if (!removeTarget || removing) return
        setRemoving(true)
        try {
            const nextAccounts = await removeSavedAccount(removeTarget.email)
            const hasOtherAccounts = nextAccounts.some((item) => item.email !== currentEmail)
            setAccounts(nextAccounts)
            if (!hasOtherAccounts) setManaging(false)
            removeSheetRef.current?.close()
            setRemoveTarget(null)
        } finally {
            setRemoving(false)
        }
    }

    const renderAccount = (account, current = false) => (
        <Pressable
            key={account.email}
            onPress={() => !current && handleAccountPress(account)}
            disabled={current || managing || Boolean(switchingAccount)}
            style={[styles.accountCard, current && styles.currentCard]}
            className="bg-[--color-bg-rh] border-[--color-text]"
        >
            <SavedAccountAvatar avatar={account.avatar} />
            <View style={styles.accountText}>
                <AppText
                    className="text-[--color-text]"
                    style={styles.accountName}
                    fontFamily="medium"
                    numberOfLines={1}
                >
                    {getAccountDisplayName(account)}
                </AppText>
                <AppText
                    className="text-[--color-text-subtle]"
                    style={styles.accountEmail}
                    fontFamily="regular"
                    numberOfLines={1}
                >
                    {account.email}
                </AppText>
            </View>
            {current ? (
                <View style={styles.currentBadge} className="bg-[--background-color-bg-up-t30]">
                    <AppText
                        style={styles.currentBadgeText}
                        className="text-[--color-text-green-deep]"
                        fontFamily="medium"
                    >
                        {t('switch_account_current_login')}
                    </AppText>
                </View>
            ) : managing ? (
                <Pressable onPress={() => openRemoveSheet(account)} hitSlop={10}>
                    <AppText
                        style={styles.removeText}
                        className="text-[--color-text-error]"
                        fontFamily="medium"
                    >
                        {t('switch_account_remove')}
                    </AppText>
                </Pressable>
            ) : switchingAccount?.email === account.email ? (
                <ActivityIndicator />
            ) : null}
        </Pressable>
    )

    return (
        <View className="flex-1 bg-[--bg-color]" style={styles.screen}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
                <AppText
                    className="text-[--color-text]"
                    style={styles.sectionTitle}
                    fontFamily="medium"
                >
                    {t('switch_account_current_section')}
                </AppText>
                {loading ? (
                    <ActivityIndicator style={styles.initialLoader} />
                ) : currentAccount ? (
                    renderAccount(currentAccount, true)
                ) : null}

                <View style={styles.sectionHeader}>
                    <AppText
                        className="text-[--color-text]"
                        style={styles.sectionTitle}
                        fontFamily="medium"
                    >
                        {t('switch_account_device_section')}
                    </AppText>
                    {otherAccounts.length > 0 ? (
                        <Pressable onPress={() => setManaging((value) => !value)} hitSlop={8}>
                            <AppText
                                className={
                                    managing
                                        ? 'text-[--color-text-green-deep]'
                                        : 'text-[--color-text-subtle]'
                                }
                                style={styles.manageText}
                                fontFamily="medium"
                            >
                                {managing ? t('switch_account_done') : t('switch_account_manage')}
                            </AppText>
                        </Pressable>
                    ) : null}
                </View>

                <View style={styles.accountList}>
                    {otherAccounts.map((account) => renderAccount(account))}
                </View>

                {!managing ? (
                    <Pressable
                        style={styles.addCard}
                        className="bg-[--color-bg-rh]"
                        onPress={handleAddAccount}
                    >
                        <View style={styles.addIcon} className="bg-[--color-text-green]">
                            <AddIcon size={30} fill="#000" strokeWidth={2} />
                        </View>
                        <View>
                            <AppText
                                className="text-[--color-text]"
                                style={styles.addTitle}
                                fontFamily="medium"
                            >
                                {t('switch_account_add')}
                            </AppText>
                            <AppText
                                className="text-[--color-text-subtle]"
                                style={styles.addSubtitle}
                            >
                                {t('switch_account_add_subtitle')}
                            </AppText>
                        </View>
                    </Pressable>
                ) : null}
            </ScrollView>

            <BottomCard ref={removeSheetRef} scrollEnabled={false}>
                <View style={styles.sheetContent}>
                    <AppText
                        className="text-[--color-text]"
                        style={styles.sheetTitle}
                        fontFamily="medium"
                    >
                        {t('switch_account_remove_title')}
                    </AppText>
                    <AppText className="text-[--color-text-subtle]" style={styles.sheetDescription}>
                        {t('switch_account_remove_description')}
                    </AppText>
                    {removeTarget ? (
                        <View style={styles.sheetAccount}>
                            <SavedAccountAvatar avatar={removeTarget.avatar} size={48} />
                            <View style={styles.accountText}>
                                <AppText
                                    className="text-[--color-text]"
                                    style={styles.sheetAccountName}
                                    fontFamily="medium"
                                >
                                    {getAccountDisplayName(removeTarget)}
                                </AppText>
                                <AppText
                                    className="text-[--color-text-subtle]"
                                    style={styles.accountEmail}
                                >
                                    {removeTarget.email}
                                </AppText>
                            </View>
                        </View>
                    ) : null}
                    <View style={styles.sheetButtons}>
                        <AppButton
                            type="gray"
                            style={styles.sheetButton}
                            className="rounded-full"
                            disabled={removing}
                            onPress={() => removeSheetRef.current?.close()}
                        >
                            {t('switch_account_cancel')}
                        </AppButton>
                        <AppButton
                            type="primary"
                            themeOverride="light"
                            style={[styles.sheetButton, styles.removeButton]}
                            className="rounded-full bg-[#FF3B30]"
                            loading={removing}
                            onPress={handleRemove}
                        >
                            <AppText style={styles.removeButtonText} fontFamily="medium">
                                {t('switch_account_remove')}
                            </AppText>
                        </AppButton>
                    </View>
                </View>
            </BottomCard>

            <Modal
                visible={Boolean(switchingAccount)}
                transparent
                animationType="fade"
                statusBarTranslucent
            >
                <View style={styles.overlay}>
                    <View className="bg-[--bg-color]" style={styles.loadingCard}>
                        <Spinner size="large" color="green" />
                        <AppText
                            className="text-[--color-text]"
                            style={styles.loadingTitle}
                            fontFamily="medium"
                        >
                            {t('switch_account_switching')}
                        </AppText>
                        <AppText className="text-[--color-text-subtle]" style={styles.loadingName}>
                            {switchingAccount ? getAccountDisplayName(switchingAccount) : ''}
                        </AppText>
                    </View>
                </View>
            </Modal>
        </View>
    )
}

const styles = StyleSheet.create({
    screen: { paddingHorizontal: proportionalScale(20) },
    content: {
        paddingTop: proportionalVerticalScale(24),
        paddingBottom: proportionalVerticalScale(40),
    },
    sectionTitle: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(22),
        fontWeight: '600',
    },
    initialLoader: { marginVertical: proportionalVerticalScale(30) },
    sectionHeader: {
        marginTop: proportionalVerticalScale(34),
        marginBottom: proportionalVerticalScale(14),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    manageText: { fontSize: proportionalFontScale(14) },
    accountList: { gap: proportionalVerticalScale(8) },
    accountCard: {
        minHeight: proportionalVerticalScale(80),
        borderRadius: proportionalScale(16),
        paddingHorizontal: proportionalScale(16),
        paddingVertical: proportionalVerticalScale(14),
        flexDirection: 'row',
        alignItems: 'center',
    },
    currentCard: {
        marginTop: proportionalVerticalScale(14),
        borderWidth: 1,
    },
    accountText: { flex: 1, minWidth: 0, marginLeft: proportionalScale(12) },
    accountName: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(20),
        fontWeight: '600',
    },
    accountEmail: {
        marginTop: proportionalVerticalScale(4),
        fontSize: proportionalFontScale(13),
        lineHeight: proportionalVerticalScale(20),
    },
    currentBadge: {
        borderRadius: proportionalScale(20),
        paddingHorizontal: proportionalScale(12),
        paddingVertical: proportionalVerticalScale(7),
    },
    currentBadgeText: { fontSize: proportionalFontScale(12), fontWeight: '600' },
    removeText: { fontSize: proportionalFontScale(14), fontWeight: '600' },
    addCard: {
        minHeight: proportionalVerticalScale(80),
        marginTop: proportionalVerticalScale(32),
        borderRadius: proportionalScale(18),
        paddingHorizontal: proportionalScale(16),
        flexDirection: 'row',
        alignItems: 'center',
        gap: proportionalScale(12),
    },
    addIcon: {
        width: proportionalScale(48),
        height: proportionalScale(48),
        borderRadius: proportionalScale(24),
        alignItems: 'center',
        justifyContent: 'center',
    },
    plusText: {
        color: '#000',
        fontSize: proportionalFontScale(34),
        lineHeight: proportionalFontScale(38),
    },
    addTitle: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(22),
        fontWeight: '600',
    },
    addSubtitle: { marginTop: proportionalVerticalScale(6), fontSize: proportionalFontScale(12) },
    sheetContent: { paddingTop: proportionalVerticalScale(8) },
    sheetTitle: {
        fontSize: proportionalFontScale(20),
        lineHeight: proportionalVerticalScale(30),
        fontWeight: '500',
    },
    sheetDescription: {
        marginTop: proportionalVerticalScale(16),
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(22),
    },
    sheetAccount: {
        marginTop: proportionalVerticalScale(22),
        borderRadius: proportionalScale(16),
        backgroundColor: 'rgba(128,128,128,0.07)',
        padding: proportionalScale(12),
        flexDirection: 'row',
        alignItems: 'center',
    },
    sheetAccountName: {
        fontSize: proportionalFontScale(15),
        lineHeight: proportionalVerticalScale(22),
        fontWeight: '600',
    },
    sheetButtons: {
        marginTop: proportionalVerticalScale(20),
        flexDirection: 'row',
        gap: proportionalScale(12),
    },
    sheetButton: { flex: 1, height: proportionalVerticalScale(48) },
    removeButton: { backgroundColor: '#FF3B30' },
    removeButtonText: { color: '#FFFFFF', fontSize: proportionalFontScale(16) },
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.58)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    loadingCard: {
        width: proportionalScale(240),
        borderRadius: proportionalScale(18),
        alignItems: 'center',
        paddingVertical: proportionalVerticalScale(34),
        paddingHorizontal: proportionalScale(20),
    },
    loadingTitle: {
        marginTop: proportionalVerticalScale(20),
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(24),
        fontWeight: '500',
    },
    loadingName: { marginTop: proportionalVerticalScale(8), fontSize: proportionalFontScale(14) },
})
