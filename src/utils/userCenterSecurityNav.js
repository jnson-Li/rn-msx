import { CommonActions } from '@react-navigation/native'

export function navigateToUserCenterSecurityTab(navigation, { successToast } = {}) {
    navigation.dispatch(
        CommonActions.navigate({
            name: 'UserCenter',
            params: {
                initialTab: 'security',
                ...(successToast ? { successToast } : {}),
            },
            merge: true,
        }),
    )
}
