import { useCallback, useState } from 'react'
import { Alert } from 'react-native'
import { useDispatch, useSelector } from 'react-redux'
import { addUserFavorites } from '@/api/favorite'
import { setPendingAddFavoritesAction } from '@/store/slices/pending-action-slice'
import { addFavoriteSymbols } from '@/store/slices/favorite-slice'
import { syncFavoriteMarketList } from '@/utils/syncFavoriteMarketList'
import { navigationRef } from '@/navigation/navigation'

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
        confirm: '去登入',
    },
    en: {
        title: 'Notice',
        message: 'This feature requires login. Would you like to go to the login page?',
        cancel: 'Cancel',
        confirm: 'Log In',
    },
    ja: {
        title: 'お知らせ',
        message: 'この機能を利用するにはログインが必要です。ログインページに移動しますか？',
        cancel: 'キャンセル',
        confirm: 'ログイン',
    },
    ko: {
        title: '알림',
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
        message: 'ฟังก์ชันนี้ต้องเข้าสู่ระบบ คุณต้องการไปที่หน้าเข้าสู่ระบบหรือไม่?',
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

const getLoginTexts = (lang) => LOGIN_I18N[lang] || LOGIN_I18N.en

const normalizeFavoriteItems = (items) => {
    const uniqueItems = new Map()

    items.forEach((item) => {
        const symbol = item?.symbol
        if (!symbol) return

        const type = Number(item?.type ?? 1)
        const uniqueKey = `${symbol}:${type}`

        if (!uniqueItems.has(uniqueKey)) {
            uniqueItems.set(uniqueKey, {
                symbol,
                type,
            })
        }
    })

    return Array.from(uniqueItems.values())
}

export const useRequireLogin = () => {
    const dispatch = useDispatch()
    const [submittingFavorites, setSubmittingFavorites] = useState(false)

    const { isLoggedIn, language } = useSelector((state) => state.user)

    const requireLogin = useCallback(
        (onAuthedAction, redirectTo, onRequireAuth) => {
            if (isLoggedIn) {
                onAuthedAction?.()
                return true
            }

            const t = getLoginTexts(language?.id)

            Alert.alert(t.title, t.message, [
                { text: t.cancel, style: 'cancel' },
                {
                    text: t.confirm,
                    onPress: async () => {
                        // 某些场景（如 BottomSheet/Modal）需要先关闭弹窗动画再跳登录，
                        try {
                            await Promise.resolve(onRequireAuth?.())
                        } finally {
                            if (navigationRef.isReady()) {
                                navigationRef.navigate('Login', redirectTo || undefined)
                            }
                        }
                    },
                },
            ])

            return false
        },
        [isLoggedIn, language?.id],
    )

    const submitFavoriteItems = useCallback(
        async (items, favoriteListParams) => {
            const normalizedItems = normalizeFavoriteItems(items)

            if (!normalizedItems.length) return

            const runSubmit = async () => {
                try {
                    setSubmittingFavorites(true)

                    await addUserFavorites({ items: normalizedItems })

                    if (favoriteListParams) {
                        await Promise.all(
                            ['home', 'market'].map((scene) =>
                                syncFavoriteMarketList(dispatch, {
                                    ...favoriteListParams,
                                    scene,
                                }),
                            ),
                        )
                    } else {
                        dispatch(addFavoriteSymbols(normalizedItems.map((item) => item.symbol)))
                    }
                } finally {
                    setSubmittingFavorites(false)
                }
            }

            return requireLogin(runSubmit, undefined, () => {
                dispatch(
                    setPendingAddFavoritesAction({
                        items: normalizedItems,
                        favoriteListParams,
                    }),
                )
            })
        },
        [dispatch, requireLogin],
    )

    return {
        requireLogin,
        isLoggedIn,
        submittingFavorites,
        submitFavoriteItems,
    }
}
