// app/hooks/useRequireLogin.ts
import { Alert } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { useSelector, useDispatch } from 'react-redux'

export const useRequireLogin = () => {
    const navigation = useNavigation()
    const { isLoggedIn } = useSelector((state) => state.user)
    console.log("isLoggedIn", isLoggedIn)
    const requireLogin = (onAuthedAction, redirectTo) => {
        if (isLoggedIn) {
            onAuthedAction()
        } else {
            Alert.alert('提示', '该功能需要登录，是否前往登录？', [
                { text: '取消', style: 'cancel' },
                {
                    text: '去登录',
                    onPress: () => {
                        navigation.navigate('Login', redirectTo)
                    },
                },
            ])
        }
    }

    return { requireLogin, isLoggedIn }
}
