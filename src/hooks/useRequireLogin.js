// app/hooks/useRequireLogin.js
import { useCallback } from 'react'
import { Alert } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { useSelector } from 'react-redux'

const LOGIN_I18N = {
    zh: {
        title: '提示',
        message: '该功能需要登录，是否前往登录？',
        cancel: '取消',
        confirm: '去登录',
    },
    'zh-TW': {
        title: '提示',
        message: '此功能需要登入，是否前往登入？',
        cancel: '取消',
        confirm: '前往登入',
    },
    en: {
        title: 'Notice',
        message: 'This feature requires login. Would you like to go to the login page?',
        cancel: 'Cancel',
        confirm: 'Log In',
    },
    ja: {
        title: 'お知らせ',
        message: 'この機能を利用するにはログインが必要です。ログイン画面へ移動しますか？',
        cancel: 'キャンセル',
        confirm: 'ログインへ',
    },
    ko: {
        title: '안내',
        message: '이 기능을 사용하려면 로그인이 필요합니다. 로그인 페이지로 이동하시겠습니까?',
        cancel: '취소',
        confirm: '로그인',
    },
    ru: {
        title: 'Уведомление',
        message:
            'Для использования этой функции необходимо войти в систему. Перейти на страницу входа?',
        cancel: 'Отмена',
        confirm: 'Войти',
    },
    es: {
        title: 'Aviso',
        message: 'Esta función requiere iniciar sesión. ¿Desea ir a la página de inicio de sesión?',
        cancel: 'Cancelar',
        confirm: 'Iniciar sesión',
    },
    pt: {
        title: 'Aviso',
        message: 'Este recurso requer login. Deseja ir para a página de login?',
        cancel: 'Cancelar',
        confirm: 'Entrar',
    },
    th: {
        title: 'แจ้งเตือน',
        message: 'ฟังก์ชันนี้ต้องเข้าสู่ระบบ คุณต้องการไปยังหน้าเข้าสู่ระบบหรือไม่?',
        cancel: 'ยกเลิก',
        confirm: 'เข้าสู่ระบบ',
    },
    vi: {
        title: 'Thông báo',
        message: 'Tính năng này yêu cầu đăng nhập. Bạn có muốn chuyển đến trang đăng nhập không?',
        cancel: 'Hủy',
        confirm: 'Đăng nhập',
    },
}

const getLoginTexts = (lang) => {
    return LOGIN_I18N[lang] || LOGIN_I18N['en']
}

export const useRequireLogin = () => {
    const navigation = useNavigation()

    const { isLoggedIn, language } = useSelector((state) => state.user)

    const requireLogin = useCallback(
        (onAuthedAction, redirectTo) => {
            if (isLoggedIn) {
                onAuthedAction?.()
                return
            }

            const t = getLoginTexts(language.id)

            Alert.alert(t.title, t.message, [
                { text: t.cancel, style: 'cancel' },
                {
                    text: t.confirm,
                    onPress: () => {
                        navigation.navigate('Login', redirectTo || undefined)
                    },
                },
            ])
        },
        [isLoggedIn, navigation, language.id],
    )

    return { requireLogin, isLoggedIn }
}
