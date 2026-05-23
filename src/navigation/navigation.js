// navigation.js
import { CommonActions, createNavigationContainerRef, StackActions } from '@react-navigation/native'

export const navigationRef = createNavigationContainerRef()

const navigation = {
    /**
     * 跳转（避免重复跳转同一页面）
     */
    navigate(name, params = {}) {
        if (!navigationRef.isReady()) return
        const current = navigationRef.getCurrentRoute()
        if (
            current?.name === name &&
            JSON.stringify(current?.params || {}) === JSON.stringify(params)
        )
            return
        navigationRef.navigate(name, params)
    },

    /**
     * 推入页面（压栈）
     */
    push(name, params) {
        if (navigationRef.isReady()) {
            navigationRef.dispatch(StackActions.push(name, params))
        }
    },

    /**
     * 替换当前页面
     */
    replace(name, params) {
        if (navigationRef.isReady()) {
            navigationRef.dispatch(StackActions.replace(name, params))
        }
    },

    /**
     * 回到 BottomTabs 并切换子 Tab。
     * 栈里已有 BottomTabs 时先 pop 回去，避免 replace 叠出两层 Tab。
     */
    navigateToBottomTab(screen, params = {}) {
        if (!navigationRef.isReady()) return

        const nestedParams = { screen, params }
        const state = navigationRef.getRootState()
        const routes = state?.routes || []
        const bottomTabsIndex = routes.findIndex((r) => r?.name === 'BottomTabs')

        if (bottomTabsIndex !== -1) {
            const popCount = routes.length - 1 - bottomTabsIndex
            if (popCount > 0) {
                navigationRef.dispatch(StackActions.pop(popCount))
            }
            navigationRef.dispatch(
                CommonActions.navigate({
                    name: 'BottomTabs',
                    params: nestedParams,
                    merge: true,
                }),
            )
            return
        }

        navigationRef.dispatch(StackActions.replace('BottomTabs', nestedParams))
    },

    /**
     * 获取当前 navigation 状态
     */
    getState() {
        return navigationRef.getState()
    },

    /**
     * 获取当前页面信息
     */
    getCurrentRoute() {
        return navigationRef.getCurrentRoute()
    },

    /**
     * 返回上一页
     */
    goBack() {
        if (navigationRef.isReady() && navigationRef.canGoBack()) {
            navigationRef.goBack()
        }
    },
}

export default navigation
