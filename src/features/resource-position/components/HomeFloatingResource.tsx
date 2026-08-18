import { RESOURCE_PAGE } from '../constants'
import useFloatingResource from '../hooks/useFloatingResource'
import FloatingResourceWindow from './FloatingResourceWindow'

/**
 * 首页浮窗挂载点。没有可展示的资源时渲染 null，不占位也不拦截点击。
 * 需要放在首页 ScrollView 之外、SearchPanel 之前，
 * 这样它既不会跟着列表滚走，又会被搜索面板正常盖住。
 */
const HomeFloatingResource = () => {
    const { floating, close, open } = useFloatingResource(RESOURCE_PAGE.HOME)

    if (!floating) return null

    return <FloatingResourceWindow resource={floating} onPress={open} onClose={close} />
}

export default HomeFloatingResource
