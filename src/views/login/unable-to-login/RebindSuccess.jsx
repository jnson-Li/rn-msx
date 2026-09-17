import React, { useEffect, useRef } from 'react'
import { View, Pressable, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation, useRoute } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import { useDispatch } from 'react-redux'
import LottieView from 'lottie-react-native'
import AppText from '@/components/AppText'
import AppButton from '@/components/AppButton'
import LoginBack from '@/assets/icon/LoginBack'
import { setLoginOrRegister } from '@/store/slices/userslices'
import finsh_big from '@/assets/lottie/finish/big/finish_big.json'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        paddingHorizontal: proportionalScale(20),
        paddingTop: proportionalVerticalScale(16),
    },
    successImage: {
        width: proportionalScale(120),
        height: proportionalScale(120),
    },
    title: {
        marginTop: proportionalVerticalScale(16),
        fontSize: proportionalFontScale(18),
        lineHeight: proportionalVerticalScale(24),
    },
    description: {
        marginTop: proportionalVerticalScale(8),
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalVerticalScale(20),
        textAlign: 'center',
    },
    limit: {
        marginTop: proportionalVerticalScale(8),
        fontSize: proportionalFontScale(13),
        lineHeight: proportionalVerticalScale(18),
        textAlign: 'center',
    },
    actionArea: {
        width: '100%',
        paddingBottom: proportionalVerticalScale(24),
    },
    actionButton: {
        height: proportionalVerticalScale(44),
        borderRadius: proportionalScale(22),
    },
    actionButtonText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalVerticalScale(24),
    },
})

const RebindSuccess = () => {
    const navigation = useNavigation()
    const route = useRoute()
    const dispatch = useDispatch()
    const { t } = useTranslation()
    const animationRef = useRef(null)
    const email = route?.params?.email || ''

    useEffect(() => {
        animationRef.current?.play()
    }, [])

    const goLogin = () => {
        dispatch(setLoginOrRegister('login'))
        navigation.reset({
            index: 0,
            routes: [{ name: 'Login' }],
        })
    }

    return (
        <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-[--bg-color]">
            <View style={styles.safeArea}>
                <Pressable onPress={goLogin}>
                    <LoginBack size={proportionalScale(26)} />
                </Pressable>

                <View className="items-center mt-[50px] flex-1">
                    <LottieView
                        ref={animationRef}
                        source={finsh_big}
                        style={styles.successImage}
                        resizeMode="contain"
                        autoPlay={false}
                        loop={false}
                    />
                    <AppText
                        className="text-center text-[--color-text]"
                        style={styles.title}
                        fontFamily="medium"
                    >
                        {t('unable_login_rebind_success_title')}
                    </AppText>
                    <AppText
                        className="text-center text-[--color-text-weak]"
                        style={styles.description}
                        fontFamily="regular"
                    >
                        {t('unable_login_rebind_success_desc_prefix')}
                        <AppText className="text-[--color-text]" fontFamily="regular">
                            {email}
                        </AppText>
                        {t('unable_login_rebind_success_desc_suffix')}
                    </AppText>
                    <AppText
                        className="text-[--color-text-weak]"
                        style={styles.limit}
                        fontFamily="regular"
                    >
                        {t('unable_login_rebind_withdraw_limit')}
                    </AppText>
                </View>

                <View style={styles.actionArea}>
                    <AppButton
                        type="contrast"
                        onPress={goLogin}
                        style={styles.actionButton}
                        textStyle={styles.actionButtonText}
                    >
                        {t('unable_login_back_to_login')}
                    </AppButton>
                </View>
            </View>
        </SafeAreaView>
    )
}

export default RebindSuccess
