// navigation.js
import { createNavigationContainerRef, StackActions } from '@react-navigation/native'

export const navigationRef = createNavigationContainerRef()

/**
 * 跳转（不会重复跳转同一页面）
 */
export function routeNavigate(name, params) {
    if (navigationRef.isReady()) {
        navigationRef.navigate(name, params)
    }
}

/**
 * 推入新页面（压栈）
 */
export function routePush(name, params) {
    if (navigationRef.isReady()) {
        navigationRef.dispatch(StackActions.push(name, params))
    }
}

/**
 * 替换当前页面
 */
export function routeReplace(name, params) {
    if (navigationRef.isReady()) {
        navigationRef.dispatch(StackActions.replace(name, params))
    }
}

/**
 * 获取当前 navigation 栈状态
 */
export function routeGetState() {
    return navigationRef.getState()
}
